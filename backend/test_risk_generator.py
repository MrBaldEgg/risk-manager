"""Быстрый тест risk_generator. Запускать из backend/."""
import app.models.user          # noqa: F401
import app.models.project       # noqa: F401
import app.models.question      # noqa: F401
import app.models.answer        # noqa: F401
import app.models.risk_analysis # noqa: F401
import app.models.risk          # noqa: F401
import app.models.matrix_point  # noqa: F401
from app.services.risk_generator import risk_generator

class FakeAnswer:
    def __init__(self, text):
        self.id = str(hash(text))
        self.text = text


TEST_CASES = [
    # (текст, категория вопроса)
    ("Опытная команда", "swot_strength"),
    ("Мало средств", "swot_weakness"),
    ("Новый продукт", "swot_opportunity"),
    ("Конкуренты", "swot_threat"),
    ("Законы", "pest_political"),
    ("курс валюты", "pest_economic"),
    ("Социальные нормы", "pest_social"),
    ("цифровизация", "pest_technological"),
    ("Повар Толя может уйти к конкуренту", "free_form"),
    ("Боюсь, что ключевой поставщик поднимет цены", "free_form"),
    ("Налоговая может прийти с проверкой", "free_form"),
    ("Утечка данных клиентов из-за взлома", "free_form"),
]


def main():
    print(f"{'Текст':<50} {'Категория':<20} {'→ Риски'}")
    print("=" * 110)

    total = 0
    for text, q_cat in TEST_CASES:
        answer = FakeAnswer(text)
        risks = risk_generator.analyze_answers(
            [answer], {answer.id: q_cat}
        )
        if risks:
            titles = ", ".join(f"{r.title} ({r.category.value})" for r in risks)
            total += len(risks)
        else:
            titles = "— (пропущено)"
        print(f"{text:<50} {q_cat:<20} → {titles}")

    print("=" * 110)
    print(f"Всего рисков: {total}")


if __name__ == "__main__":
    main()