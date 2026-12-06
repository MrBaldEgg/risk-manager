import re
import uuid
from typing import Dict, List, Optional, Set

from app.models.answer import Answer
from app.models.risk import Risk, RiskCategory


# Ленивая загрузка spaCy
_NLP = None
_SPACY_OK: Optional[bool] = None


def _get_nlp():
    global _NLP, _SPACY_OK
    if _SPACY_OK is None:
        try:
            import spacy
            _NLP = spacy.load("ru_core_news_sm")
            _SPACY_OK = True
        except (ImportError, OSError):
            _NLP = None
            _SPACY_OK = False
    return _NLP


# Категории вопросов, из которых СТОИТ генерировать риски
RISKY_QUESTION_CATEGORIES = {
    "swot_weakness", "swot_threat",
    "pest_political", "pest_economic",
    "pest_social", "pest_technological",
    "free_form",
}

# Категории, из которых риски НЕ генерируем (позитивные сектора)
SAFE_QUESTION_CATEGORIES = {
    "swot_strength", "swot_opportunity",
}


class RiskGenerator:
    """
    Генератор рисков на основе ответов анкеты.
    
    Использует лемматизацию (spaCy ru_core_news_sm) + расширенный
    доменный словарь + контекстные правила.
    """

    KEYWORDS_MAP: Dict[str, RiskCategory] = {
        # Кадровые
        "сотрудник": RiskCategory.PERSONNEL,
        "работник": RiskCategory.PERSONNEL,
        "специалист": RiskCategory.PERSONNEL,
        "кадр": RiskCategory.PERSONNEL,
        "команда": RiskCategory.PERSONNEL,
        "персонал": RiskCategory.PERSONNEL,
        "повар": RiskCategory.PERSONNEL,
        "бариста": RiskCategory.PERSONNEL,
        "программист": RiskCategory.PERSONNEL,
        "разработчик": RiskCategory.PERSONNEL,
        "менеджер": RiskCategory.PERSONNEL,
        "уволиться": RiskCategory.PERSONNEL,
        "уйти": RiskCategory.PERSONNEL,
        "текучесть": RiskCategory.PERSONNEL,
        "квалификация": RiskCategory.PERSONNEL,
        "обучение": RiskCategory.PERSONNEL,
        "наставник": RiskCategory.PERSONNEL,
        "мотивация": RiskCategory.PERSONNEL,

        # Финансовые
        "деньги": RiskCategory.FINANCIAL,
        "средство": RiskCategory.FINANCIAL,
        "финансы": RiskCategory.FINANCIAL,
        "прибыль": RiskCategory.FINANCIAL,
        "убыток": RiskCategory.FINANCIAL,
        "касса": RiskCategory.FINANCIAL,
        "кредит": RiskCategory.FINANCIAL,
        "инвестиция": RiskCategory.FINANCIAL,
        "бюджет": RiskCategory.FINANCIAL,
        "стоимость": RiskCategory.FINANCIAL,
        "расход": RiskCategory.FINANCIAL,
        "затрата": RiskCategory.FINANCIAL,
        "валюта": RiskCategory.FINANCIAL,
        "курс": RiskCategory.FINANCIAL,
        "инфляция": RiskCategory.FINANCIAL,
        "аренда": RiskCategory.FINANCIAL,

        # Правовые
        "налог": RiskCategory.LEGAL,
        "закон": RiskCategory.LEGAL,
        "законодательство": RiskCategory.LEGAL,
        "проверка": RiskCategory.LEGAL,
        "лицензия": RiskCategory.LEGAL,
        "суд": RiskCategory.LEGAL,
        "договор": RiskCategory.LEGAL,
        "штраф": RiskCategory.LEGAL,
        "санкция": RiskCategory.LEGAL,
        "регулирование": RiskCategory.LEGAL,

        # Рыночные
        "конкурент": RiskCategory.MARKET,
        "конкуренция": RiskCategory.MARKET,
        "спрос": RiskCategory.MARKET,
        "клиент": RiskCategory.MARKET,
        "рынок": RiskCategory.MARKET,
        "продажа": RiskCategory.MARKET,
        "реклама": RiskCategory.MARKET,
        "демпинг": RiskCategory.MARKET,
        "демпинговать": RiskCategory.MARKET,

        # Операционные
        "поставщик": RiskCategory.OPERATIONAL,
        "поставка": RiskCategory.OPERATIONAL,
        "логистика": RiskCategory.OPERATIONAL,
        "оборудование": RiskCategory.OPERATIONAL,
        "сбой": RiskCategory.OPERATIONAL,
        "остановка": RiskCategory.OPERATIONAL,
        "качество": RiskCategory.OPERATIONAL,
        "брак": RiskCategory.OPERATIONAL,
        "производство": RiskCategory.OPERATIONAL,
        "ремонт": RiskCategory.OPERATIONAL,

        # ИТ
        "данные": RiskCategory.IT,
        "безопасность": RiskCategory.IT,
        "взлом": RiskCategory.IT,
        "сервер": RiskCategory.IT,
        "сайт": RiskCategory.IT,
        "технология": RiskCategory.IT,
        "цифровизация": RiskCategory.IT,
        "программа": RiskCategory.IT,
        "приложение": RiskCategory.IT,
        "данные": RiskCategory.IT,
        "данный": RiskCategory.IT,

        # Репутационные
        "репутация": RiskCategory.REPUTATIONAL,
        "отзыв": RiskCategory.REPUTATIONAL,
        "жалоба": RiskCategory.REPUTATIONAL,
        "скандал": RiskCategory.REPUTATIONAL,
        "имидж": RiskCategory.REPUTATIONAL,
        "норма": RiskCategory.REPUTATIONAL,
        "социальный": RiskCategory.REPUTATIONAL,
    }

    PHRASE_KEYWORDS: Dict[str, RiskCategory] = {
        "курс валюта": RiskCategory.FINANCIAL,
        "арендная плата": RiskCategory.FINANCIAL,
        "ключевой сотрудник": RiskCategory.PERSONNEL,
        "ключевой специалист": RiskCategory.PERSONNEL,
        "текучка кадр": RiskCategory.PERSONNEL,
        "утечка данные": RiskCategory.IT,
        "сбой оборудование": RiskCategory.OPERATIONAL,
        "проверка налоговая": RiskCategory.LEGAL,
        "социальная норма": RiskCategory.REPUTATIONAL,
        "новый конкурент": RiskCategory.MARKET,
    }

    ALARM_WORDS = {
        "бояться", "страшно", "катастрофа", "критично", "ужас",
        "переживать", "беспокоить", "риск", "угроза", "опасность",
        "возможно", "мочь", "потерять", "потеря",
    }

    KEYWORD_TITLES: Dict[str, str] = {
        "уйти": "Уход ключевого сотрудника",
        "уволиться": "Уход ключевого сотрудника",
        "текучесть": "Высокая текучесть кадров",
        "квалификация": "Снижение квалификации персонала",
        "конкурент": "Усиление конкуренции",
        "конкуренция": "Усиление конкуренции",
        "демпинг": "Ценовая война с конкурентами",
        "демпинговать": "Ценовая война с конкурентами",
        "валюта": "Валютные колебания",
        "курс": "Валютные колебания",
        "налог": "Рост налоговой нагрузки",
        "закон": "Изменение законодательства",
        "законодательство": "Изменение законодательства",
        "проверка": "Внеплановая проверка",
        "штраф": "Штрафы и санкции",
        "поставщик": "Сбой поставок",
        "поставка": "Сбой поставок",
        "оборудование": "Поломка оборудования",
        "сбой": "Отказ ИТ-систем",
        "данные": "Утечка данных",
        "взлом": "Кибератака",
        "сайт": "Отказ сайта",
        "репутация": "Потеря репутации",
        "отзыв": "Негативные отзывы",
        "жалоба": "Поток жалоб клиентов",
        "скандал": "Репутационный скандал",
        "средство": "Нехватка оборотных средств",
        "деньги": "Кассовый разрыв",
        "бюджет": "Превышение бюджета",
        "аренда": "Рост арендной платы",
        "спрос": "Падение спроса",
        "клиент": "Потеря клиентов",
        "цифровизация": "Отставание в цифровизации",
        "норма": "Изменение социальных норм",
        "социальный": "Изменение социальных норм",
        "данный": "Утечка данных",
    }

    RISK_TITLES = {
        RiskCategory.PERSONNEL: [
            "Потеря ключевого сотрудника",
            "Снижение квалификации персонала",
            "Высокая текучесть кадров",
        ],
        RiskCategory.FINANCIAL: [
            "Кассовый разрыв",
            "Рост расходов",
            "Снижение прибыльности",
        ],
        RiskCategory.MARKET: [
            "Усиление конкуренции",
            "Падение спроса",
            "Потеря клиентов",
        ],
        RiskCategory.LEGAL: [
            "Изменение законодательства",
            "Штрафы и санкции",
            "Проблемы с регулированием",
        ],
        RiskCategory.OPERATIONAL: [
            "Сбой поставок",
            "Поломка оборудования",
            "Снижение качества продукции",
        ],
        RiskCategory.IT: [
            "Утечка данных",
            "Кибератака",
            "Отказ ИТ-систем",
        ],
        RiskCategory.REPUTATIONAL: [
            "Негативные отзывы",
            "Потеря доверия клиентов",
            "Репутационный скандал",
        ],
    }

    def _normalize(self, text: str) -> str:
        """Лемматизация через spaCy. Fallback на lower() если модель недоступна."""
        if not text:
            return ""
        nlp = _get_nlp()
        if nlp is not None:
            doc = nlp(text.lower())
            return " ".join(tok.lemma_ for tok in doc if not tok.is_space)
        return text.lower()

    def _split_into_phrases(self, text: str) -> List[str]:
        text = re.sub(r"\s+и\s+", "|", text)
        text = re.sub(r"\s+а также\s+", "|", text)
        text = re.sub(r"\s+еще\s+", "|", text)
        text = re.sub(r"\s+также\s+", "|", text)
        phrases = re.split(r"[.,;|]", text)
        return [p.strip() for p in phrases if p.strip()]

    def _find_keywords(self, normalized: str) -> List[str]:
        """
        Возвращает список найденных ключей, отсортированный по убыванию длины.
        Более специфичные (длинные) ключи идут первыми — их title выигрывает.
        """
        found: Set[str] = set()
        words = set(normalized.split())

        for kw in self.KEYWORDS_MAP:
            if kw in words:
                found.add(kw)

        for phrase in self.PHRASE_KEYWORDS:
            if phrase in normalized:
                found.add(phrase)

        return sorted(found, key=len, reverse=True)

    def _keyword_category(self, keyword: str) -> RiskCategory:
        if keyword in self.KEYWORDS_MAP:
            return self.KEYWORDS_MAP[keyword]
        return self.PHRASE_KEYWORDS[keyword]

    def _pick_title(self, category: RiskCategory, keyword: str) -> str:
        if keyword in self.KEYWORD_TITLES:
            return self.KEYWORD_TITLES[keyword]
        return self.RISK_TITLES.get(category, ["Неопределенный риск"])[0]

    def analyze_answers(
        self,
        answers: List[Answer],
        question_categories: Optional[Dict[str, str]] = None,
    ) -> List[Risk]:
        """
        Генерирует риски из ответов.
        
        Args:
            answers: список Answer-объектов
            question_categories: {answer_id: "swot_strength"|...}. 
                Если не передан — все ответы считаются рисковыми.
                Ответы из SAFE_QUESTION_CATEGORIES пропускаются.
        """
        risks: List[Risk] = []
        used_categories: Set[RiskCategory] = set()

        for answer in answers:
            if not answer.text or not answer.text.strip():
                continue

            # Пропускаем позитивные сектора (сильные стороны, возможности)
            if question_categories:
                q_cat = question_categories.get(answer.id)
                if q_cat in SAFE_QUESTION_CATEGORIES:
                    continue

            for phrase in self._split_into_phrases(answer.text):
                normalized = self._normalize(phrase)
                for keyword in self._find_keywords(normalized):
                    category = self._keyword_category(keyword)
                    if category in used_categories:
                        continue
                    risk = self._create_risk(phrase, normalized, category, keyword)
                    risks.append(risk)
                    used_categories.add(category)

        return risks

    def _create_risk(
        self,
        phrase: str,
        normalized: str,
        category: RiskCategory,
        keyword: str,
    ) -> Risk:
        title = self._pick_title(category, keyword)

        probability = 2
        impact = 2
        if self.ALARM_WORDS & set(normalized.split()):
            probability = 3
            impact = 3

        risk = Risk(
            id=str(uuid.uuid4()),
            title=title,
            description=phrase[:500],
            category=category,
            probability=probability,
            impact=impact,
        )
        risk.calculate_priority()
        return risk


risk_generator = RiskGenerator()