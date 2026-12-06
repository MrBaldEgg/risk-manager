"""Банк типовых решений.

Структура: список словарей.
- id              — уникальный строковый ID (≤36 символов)
- risk_category   — personnel | financial | market | legal | operational | it | reputational
- business_sphere — None (для всех) или retail/services/production/it/construction/logistics/finance/other
- title           — название
- description     — краткое описание
- duration_days   — срок по умолчанию (дней)
- steps           — список {order, title, offset_days}
"""

SOLUTION_BANK = [
    # ============ PERSONNEL ============
    {
        "id": "tpl-personnel-docs",
        "risk_category": "personnel",
        "business_sphere": None,
        "title": "Документирование процессов",
        "description": "Снижает зависимость от конкретных сотрудников: знания фиксируются в документах и видеоинструкциях.",
        "duration_days": 30,
        "steps": [
            {"order": 1, "title": "Описать ключевые процессы", "offset_days": 3},
            {"order": 2, "title": "Записать видеоинструкции", "offset_days": 10},
            {"order": 3, "title": "Проверить с новым сотрудником", "offset_days": 20},
            {"order": 4, "title": "Обновить документацию", "offset_days": 30},
        ],
    },
    {
        "id": "tpl-personnel-mentor",
        "risk_category": "personnel",
        "business_sphere": None,
        "title": "Система наставничества",
        "description": "Помогает быстрее вводить новых сотрудников и передавать знания внутри команды.",
        "duration_days": 60,
        "steps": [
            {"order": 1, "title": "Выбрать наставников", "offset_days": 7},
            {"order": 2, "title": "Составить программу", "offset_days": 21},
            {"order": 3, "title": "Провести первые сессии", "offset_days": 40},
            {"order": 4, "title": "Собрать обратную связь", "offset_days": 60},
        ],
    },
    {
        "id": "tpl-personnel-reserve",
        "risk_category": "personnel",
        "business_sphere": None,
        "title": "Кадровый резерв",
        "description": "Заранее подготовленные кандидаты на критические позиции — закрывает риск внезапного ухода.",
        "duration_days": 90,
        "steps": [
            {"order": 1, "title": "Определить критические позиции", "offset_days": 14},
            {"order": 2, "title": "Найти кандидатов", "offset_days": 30},
            {"order": 3, "title": "Провести обучение", "offset_days": 60},
            {"order": 4, "title": "Аттестовать резерв", "offset_days": 90},
        ],
    },

    # ============ FINANCIAL ============
    {
        "id": "tpl-financial-cushion",
        "risk_category": "financial",
        "business_sphere": None,
        "title": "Финансовая подушка",
        "description": "Резервный фонд на 3 месяца расходов — защищает от кассовых разрывов.",
        "duration_days": 90,
        "steps": [
            {"order": 1, "title": "Рассчитать месячный минимум", "offset_days": 7},
            {"order": 2, "title": "Открыть резервный счёт", "offset_days": 14},
            {"order": 3, "title": "Настроить автоотчисления", "offset_days": 30},
            {"order": 4, "title": "Набрать 3-месячный резерв", "offset_days": 90},
        ],
    },
    {
        "id": "tpl-financial-diversify",
        "risk_category": "financial",
        "business_sphere": None,
        "title": "Диверсификация поставщиков",
        "description": "Снижает зависимость от одного поставщика и ценовых колебаний.",
        "duration_days": 60,
        "steps": [
            {"order": 1, "title": "Найти альтернативы", "offset_days": 14},
            {"order": 2, "title": "Согласовать условия", "offset_days": 30},
            {"order": 3, "title": "Пробная поставка", "offset_days": 45},
            {"order": 4, "title": "Заключить договор", "offset_days": 60},
        ],
    },
    {
        "id": "tpl-financial-budget",
        "risk_category": "financial",
        "business_sphere": None,
        "title": "Пересмотр бюджета",
        "description": "Ревизия расходов и поиск точек оптимизации.",
        "duration_days": 30,
        "steps": [
            {"order": 1, "title": "Собрать все расходы", "offset_days": 7},
            {"order": 2, "title": "Выявить лишнее", "offset_days": 14},
            {"order": 3, "title": "Согласовать оптимизацию", "offset_days": 21},
            {"order": 4, "title": "Внедрить изменения", "offset_days": 30},
        ],
    },

    # ============ MARKET ============
    {
        "id": "tpl-market-monitoring",
        "risk_category": "market",
        "business_sphere": None,
        "title": "Мониторинг конкурентов",
        "description": "Регулярный обзор цен, акций и позиционирования конкурентов.",
        "duration_days": 30,
        "steps": [
            {"order": 1, "title": "Составить список конкурентов", "offset_days": 3},
            {"order": 2, "title": "Настроить регулярный сбор данных", "offset_days": 14},
            {"order": 3, "title": "Первый отчёт с выводами", "offset_days": 30},
        ],
    },
    {
        "id": "tpl-market-loyalty",
        "risk_category": "market",
        "business_sphere": None,
        "title": "Программа лояльности",
        "description": "Удержание клиентов через бонусы, скидки и специальные предложения.",
        "duration_days": 60,
        "steps": [
            {"order": 1, "title": "Определить целевую аудиторию", "offset_days": 7},
            {"order": 2, "title": "Разработать механику", "offset_days": 21},
            {"order": 3, "title": "Запустить пилот", "offset_days": 40},
            {"order": 4, "title": "Оценить результаты", "offset_days": 60},
        ],
    },
    {
        "id": "tpl-market-channels",
        "risk_category": "market",
        "business_sphere": None,
        "title": "Диверсификация каналов",
        "description": "Расширение способов привлечения и продаж, чтобы не зависеть от одного канала.",
        "duration_days": 90,
        "steps": [
            {"order": 1, "title": "Аудит текущих каналов", "offset_days": 14},
            {"order": 2, "title": "Выбрать 2 новых", "offset_days": 30},
            {"order": 3, "title": "Протестировать", "offset_days": 60},
            {"order": 4, "title": "Масштабировать успешные", "offset_days": 90},
        ],
    },

    # ============ LEGAL ============
    {
        "id": "tpl-legal-audit",
        "risk_category": "legal",
        "business_sphere": None,
        "title": "Юридический аудит",
        "description": "Проверка договоров, документов и соответствия требованиям.",
        "duration_days": 30,
        "steps": [
            {"order": 1, "title": "Собрать документы", "offset_days": 7},
            {"order": 2, "title": "Провести анализ", "offset_days": 21},
            {"order": 3, "title": "Устранить замечания", "offset_days": 30},
        ],
    },
    {
        "id": "tpl-legal-consult",
        "risk_category": "legal",
        "business_sphere": None,
        "title": "Регулярные консультации",
        "description": "Подписка на юридическое сопровождение или регулярные встречи с юристом.",
        "duration_days": 14,
        "steps": [
            {"order": 1, "title": "Выбрать юриста/фирму", "offset_days": 7},
            {"order": 2, "title": "Согласовать регламент", "offset_days": 14},
        ],
    },
    {
        "id": "tpl-legal-monitoring",
        "risk_category": "legal",
        "business_sphere": None,
        "title": "Подписка на изменения законодательства",
        "description": "Регулярное отслеживание изменений в профильных законах.",
        "duration_days": 7,
        "steps": [
            {"order": 1, "title": "Выбрать источники (Консультант, рассылки)", "offset_days": 3},
            {"order": 2, "title": "Настроить уведомления", "offset_days": 7},
        ],
    },

    # ============ OPERATIONAL ============
    {
        "id": "tpl-operational-backup-supplier",
        "risk_category": "operational",
        "business_sphere": None,
        "title": "Резервный поставщик",
        "description": "Второй поставщик ключевых позиций — подстраховка от сбоев основного.",
        "duration_days": 60,
        "steps": [
            {"order": 1, "title": "Определить критичные позиции", "offset_days": 7},
            {"order": 2, "title": "Найти альтернативы", "offset_days": 21},
            {"order": 3, "title": "Пробная закупка", "offset_days": 40},
            {"order": 4, "title": "Заключить договор", "offset_days": 60},
        ],
    },
    {
        "id": "tpl-operational-maintenance",
        "risk_category": "operational",
        "business_sphere": None,
        "title": "Плановое ТО",
        "description": "Регулярное обслуживание оборудования для предотвращения поломок.",
        "duration_days": 30,
        "steps": [
            {"order": 1, "title": "Составить график ТО", "offset_days": 7},
            {"order": 2, "title": "Провести первое ТО", "offset_days": 21},
            {"order": 3, "title": "Зафиксировать результат", "offset_days": 30},
        ],
    },
    {
        "id": "tpl-operational-insurance",
        "risk_category": "operational",
        "business_sphere": None,
        "title": "Страхование оборудования",
        "description": "Страховка от поломок и потери оборудования.",
        "duration_days": 14,
        "steps": [
            {"order": 1, "title": "Собрать предложения страховщиков", "offset_days": 7},
            {"order": 2, "title": "Заключить договор", "offset_days": 14},
        ],
    },

    # ============ IT ============
    {
        "id": "tpl-it-backup",
        "risk_category": "it",
        "business_sphere": None,
        "title": "Резервное копирование",
        "description": "Регулярные бэкапы критичных данных с проверкой восстановления.",
        "duration_days": 14,
        "steps": [
            {"order": 1, "title": "Определить критичные данные", "offset_days": 3},
            {"order": 2, "title": "Настроить автобэкапы", "offset_days": 7},
            {"order": 3, "title": "Проверить восстановление", "offset_days": 14},
        ],
    },
    {
        "id": "tpl-it-2fa",
        "risk_category": "it",
        "business_sphere": None,
        "title": "Двухфакторная аутентификация",
        "description": "Защита аккаунтов от взлома пароля.",
        "duration_days": 7,
        "steps": [
            {"order": 1, "title": "Включить 2FA в ключевых сервисах", "offset_days": 3},
            {"order": 2, "title": "Обучить сотрудников", "offset_days": 7},
        ],
    },
    {
        "id": "tpl-it-training",
        "risk_category": "it",
        "business_sphere": None,
        "title": "Обучение ИТ-гигиене",
        "description": "Сотрудники учатся распознавать фишинг и соблюдать базовую безопасность.",
        "duration_days": 30,
        "steps": [
            {"order": 1, "title": "Подготовить материалы", "offset_days": 7},
            {"order": 2, "title": "Провести занятие", "offset_days": 21},
            {"order": 3, "title": "Тест на закрепление", "offset_days": 30},
        ],
    },

    # ============ REPUTATIONAL ============
    {
        "id": "tpl-reputational-reviews",
        "risk_category": "reputational",
        "business_sphere": None,
        "title": "Работа с отзывами",
        "description": "Системный сбор и ответы на отзывы клиентов.",
        "duration_days": 30,
        "steps": [
            {"order": 1, "title": "Собрать отзывы за период", "offset_days": 7},
            {"order": 2, "title": "Ответить на негатив", "offset_days": 21},
            {"order": 3, "title": "Внедрить регулярный процесс", "offset_days": 30},
        ],
    },
    {
        "id": "tpl-reputational-content",
        "risk_category": "reputational",
        "business_sphere": None,
        "title": "Публичный контент",
        "description": "Регулярные публикации о компании для формирования имиджа.",
        "duration_days": 60,
        "steps": [
            {"order": 1, "title": "Определить площадки", "offset_days": 7},
            {"order": 2, "title": "Создать контент-план", "offset_days": 21},
            {"order": 3, "title": "Первые 5 публикаций", "offset_days": 60},
        ],
    },
    {
        "id": "tpl-reputational-crisis",
        "risk_category": "reputational",
        "business_sphere": None,
        "title": "Кризисный PR-план",
        "description": "Заранее подготовленный сценарий действий при репутационном кризисе.",
        "duration_days": 45,
        "steps": [
            {"order": 1, "title": "Определить возможные сценарии", "offset_days": 14},
            {"order": 2, "title": "Назначить ответственных", "offset_days": 21},
            {"order": 3, "title": "Подготовить шаблоны сообщений", "offset_days": 30},
            {"order": 4, "title": "Провести учебную тревогу", "offset_days": 45},
        ],
    },
]