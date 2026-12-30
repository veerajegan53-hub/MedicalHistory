"""
Builds a plain-language medical summary from REAL patient data only.
No fabricated content is ever inserted - if a field is empty, it is
simply omitted from the summary.

If ANTHROPIC_API_KEY is configured, an LLM is used to produce a more
natural summary from the same structured data. Otherwise a deterministic
rule-based summary is generated, so the feature works fully offline.
"""
import os

LABELS = {
    "en": {
        "header": "Medical Summary",
        "patient": "Patient",
        "history": "Medical History",
        "conditions": "Previous conditions",
        "allergies": "Allergies",
        "medications": "Current medications",
        "treatments": "Previous treatments",
        "documents": "Uploaded Reports",
        "no_history": "No medical history has been entered yet.",
        "no_documents": "No reports have been uploaded yet.",
        "disclaimer": "AI-generated summary. This is not a medical diagnosis.",
    },
    "ta": {
        "header": "மருத்துவ சுருக்கம்",
        "patient": "நோயாளி",
        "history": "மருத்துவ வரலாறு",
        "conditions": "முந்தைய நோய்கள்",
        "allergies": "ஒவ்வாமைகள்",
        "medications": "தற்போதைய மருந்துகள்",
        "treatments": "முந்தைய சிகிச்சைகள்",
        "documents": "பதிவேற்றப்பட்ட அறிக்கைகள்",
        "no_history": "இதுவரை மருத்துவ வரலாறு எதுவும் பதிவு செய்யப்படவில்லை.",
        "no_documents": "இதுவரை அறிக்கைகள் எதுவும் பதிவேற்றப்படவில்லை.",
        "disclaimer": "AI உருவாக்கிய சுருக்கம். இது ஒரு மருத்துவ நோயறிதல் அல்ல.",
    },
}


def _lang(language):
    return LABELS.get(language, LABELS["en"])


def build_rule_based_summary(patient, medical_history, documents, language):
    L = _lang(language)
    lines = [f"{L['header']} - {patient.get('full_name', '')}", ""]

    lines.append(f"## {L['history']}")
    if medical_history:
        h = medical_history[0]
        if h.get("previous_conditions"):
            lines.append(f"- {L['conditions']}: {h['previous_conditions']}")
        if h.get("allergies"):
            lines.append(f"- {L['allergies']}: {h['allergies']}")
        if h.get("current_medications"):
            lines.append(f"- {L['medications']}: {h['current_medications']}")
        if h.get("previous_treatments"):
            lines.append(f"- {L['treatments']}: {h['previous_treatments']}")
        if len(lines) == 2:  # nothing was appended
            lines.append(f"- {L['no_history']}")
    else:
        lines.append(f"- {L['no_history']}")

    lines.append("")
    lines.append(f"## {L['documents']}")
    if documents:
        for doc in documents:
            doc_type = doc.get("document_type", "other")
            name = doc.get("file_name", "")
            lines.append(f"- {doc_type}: {name}")
    else:
        lines.append(f"- {L['no_documents']}")

    lines.append("")
    lines.append(f"_{L['disclaimer']}_")
    return "\n".join(lines)


def build_llm_summary(patient, medical_history, documents, language):
    import anthropic

    client = anthropic.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
    lang_name = "Tamil" if language == "ta" else "English"

    prompt = (
        f"Write a short, simple, patient-friendly medical summary in {lang_name}. "
        "Use ONLY the structured data given below - do not invent any facts. "
        "Organize it with clear short sections. End with this exact line translated "
        f"into {lang_name}: 'AI-generated summary. This is not a medical diagnosis.'\n\n"
        f"Patient: {patient}\n"
        f"Medical history entries: {medical_history}\n"
        f"Uploaded documents: {documents}\n"
    )

    message = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=600,
        messages=[{"role": "user", "content": prompt}],
    )
    return "".join(block.text for block in message.content if block.type == "text")


def generate_summary(patient, medical_history, documents, language="en"):
    language = language if language in LABELS else "en"
    if os.environ.get("ANTHROPIC_API_KEY"):
        try:
            return build_llm_summary(patient, medical_history, documents, language)
        except Exception:
            # Fall back safely rather than failing the whole request
            return build_rule_based_summary(patient, medical_history, documents, language)
    return build_rule_based_summary(patient, medical_history, documents, language)
