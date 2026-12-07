import pytest

from app import llm


@pytest.mark.parametrize("question", ["Explain crop rotation", "Latest mandi prices"])
def test_only_configured_provider_is_called(monkeypatch, question):
    monkeypatch.setenv("OPENAI_API_KEY", " ")
    monkeypatch.setenv("PERPLEXITY_API_KEY", "")
    monkeypatch.setenv("GEMINI_API_KEY", "fixture")
    monkeypatch.setenv("GEMINI_MODEL", "fixture-model")
    calls = []

    def unavailable(*args):
        pytest.fail("An unconfigured provider was called")

    def gemini(*args):
        calls.append(args)
        return "Fixture advice", "gemini"

    monkeypatch.setattr(llm, "ask_openai", unavailable)
    monkeypatch.setattr(llm, "ask_perplexity", lambda *args: unavailable(*args))
    monkeypatch.setattr(llm, "ask_gemini", gemini)
    assert llm.route_models(question, "English") == ("Fixture advice", "gemini")
    assert calls == [(question, "English")]


def test_missing_credentials_remain_unavailable(monkeypatch):
    for name in ("OPENAI_API_KEY", "PERPLEXITY_API_KEY", "GEMINI_API_KEY"):
        monkeypatch.setenv(name, " ")
    with pytest.raises(llm.AdvisorUnavailable) as error:
        llm.route_models("Explain crop rotation", "English")
    assert error.value.status == 503


def test_failing_configured_provider_uses_available_fallback(monkeypatch):
    monkeypatch.delenv("ADVICE_PRIMARY_PROVIDER", raising=False)
    monkeypatch.setenv("OPENAI_API_KEY", "fixture")
    monkeypatch.setenv("PERPLEXITY_API_KEY", "")
    monkeypatch.setenv("GEMINI_API_KEY", "fixture")
    monkeypatch.setenv("GEMINI_MODEL", "fixture-model")
    calls = []

    def openai(*args):
        calls.append("openai")
        raise TimeoutError()

    def perplexity(*args):
        pytest.fail("An unconfigured fallback was called")

    def gemini(*args):
        calls.append("gemini")
        return "Fixture advice", "gemini"

    monkeypatch.setattr(llm, "ask_openai", openai)
    monkeypatch.setattr(llm, "ask_perplexity", perplexity)
    monkeypatch.setattr(llm, "ask_gemini", gemini)
    assert llm.route_models("Explain crop rotation", "English")[1] == "gemini"
    assert calls == ["openai", "gemini"]


def test_gemini_can_be_primary_without_removing_openai_credentials(monkeypatch):
    monkeypatch.setenv("ADVICE_PRIMARY_PROVIDER", "gemini")
    monkeypatch.setenv("OPENAI_API_KEY", "fixture")
    monkeypatch.setenv("GEMINI_API_KEY", "fixture")
    monkeypatch.setenv("GEMINI_MODEL", "fixture-model")

    def unexpected_openai(*args):
        pytest.fail("OpenAI should not be called while Gemini is responding")

    monkeypatch.setattr(llm, "ask_openai", unexpected_openai)
    monkeypatch.setattr(llm, "ask_gemini", lambda *args: ("Fixture advice", "gemini"))
    assert llm.route_models("Explain crop rotation", "English")[1] == "gemini"


def test_mirror_uses_current_question_and_does_not_translate_shared_terms(monkeypatch):
    monkeypatch.setenv("ADVICE_PRIMARY_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "fixture")
    monkeypatch.setenv("GEMINI_MODEL", "fixture-model")

    def gemini(question, language_instruction):
        assert question == "Seed storage कैसे करें?"
        assert (
            "natural mix of languages used in the current question"
            in language_instruction
        )
        assert "entirely in English, reply entirely in English" in language_instruction
        assert "native script" in language_instruction
        assert "unclear, use English" in language_instruction
        return "Seeds सूखी जगह रखें।", "gemini"

    monkeypatch.setattr(llm, "ask_gemini", gemini)
    assert (
        llm.route_models("Seed storage कैसे करें?", "English", mirror_language=True)[1]
        == "gemini"
    )
