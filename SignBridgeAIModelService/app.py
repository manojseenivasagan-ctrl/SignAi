import base64
import gc
import io
import os
import re
import tempfile
import threading

os.environ.setdefault("OMP_NUM_THREADS", "2")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "2")
os.environ.setdefault("MKL_NUM_THREADS", "2")

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)

os.environ.setdefault("YOLO_CONFIG_DIR", os.path.join(BASE_DIR, ".ultralytics"))

import torch
import yaml
from deep_translator import GoogleTranslator
from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from gtts import gTTS
from PIL import Image

torch.set_num_threads(2)

WEIGHTS_PATH = os.path.abspath(os.environ.get("WEIGHTS_PATH", os.path.join(ROOT_DIR, "weights.pt")))
DATA_YAML_PATH = os.path.abspath(os.environ.get("DATA_YAML_PATH", os.path.join(ROOT_DIR, "data.yaml")))
SIGNS_DIR = os.path.abspath(
    os.environ.get(
        "SIGNS_DIR",
        os.path.join(ROOT_DIR, "SignBridgeAIFrontend", "SignAiFrontend", "public", "signs"),
    )
)
DEFAULT_THRESHOLD = float(os.environ.get("DETECTION_THRESHOLD", "0.45"))
WHISPER_MODEL_SIZE = os.environ.get("WHISPER_MODEL", "tiny")

LANG_CODE_MAP = {
    "english": "en",
    "tamil": "ta",
    "hindi": "hi",
    "telugu": "te",
}

PHRASE_SYNONYMS = {
    "medical help": ("medical_help", "MEDICAL_HELP", "Medical Help"),
    "call a doctor": ("doctor", "DOCTOR", "Doctor"),
    "call doctor": ("doctor", "DOCTOR", "Doctor"),
    "doctor": ("doctor", "DOCTOR", "Doctor"),
    "physician": ("doctor", "DOCTOR", "Doctor"),
    "hospital": ("hospital", "HOSPITAL", "Hospital"),
    "emergency": ("emergency", "EMERGENCY", "Emergency"),
    "food": ("food", "FOOD", "Food"),
    "stop": ("stop", "STOP", "Stop"),
    "call": ("call", "CALL", "Call"),
    "thank you": ("thank_you", "THANK_YOU", "Thank you"),
    "thanks": ("thank_you", "THANK_YOU", "Thank you"),
    "headache": ("headache", "HEADACHE", "Headache"),
    "pain": ("pain", "PAIN", "Pain"),
    "hurt": ("pain", "PAIN", "Pain"),
    "ache": ("pain", "PAIN", "Pain"),
    "medicine": ("medicine", "MEDICINE", "Medicine"),
    "tablet": ("medicine", "MEDICINE", "Medicine"),
    "french fries": ("french_fries", "FRENCH_FRIES", "French fries"),
    "credit card": ("credit_card", "CREDIT_CARD", "Credit card"),
    "need help": ("need_help", "NEED_HELP", "Need Help"),
    "help": ("help", "HELP", "Help"),
    "assist": ("help", "HELP", "Help"),
    "need": ("need", "NEED", "Need"),
    "want": ("need", "NEED", "Need"),
    "require": ("need", "NEED", "Need"),
    "water": ("water", "WATER", "Water"),
    "thirsty": ("water", "WATER", "Water"),
    "please": ("please", "PLEASE", "Please"),
    "hello": ("hello", "HELLO", "Hello"),
    "hi": ("hello", "HELLO", "Hello"),
    "hey": ("hello", "HELLO", "Hello"),
    "sorry": ("sorry", "SORRY", "Sorry"),
    "ok": ("yes", "YES", "Yes"),
    "okay": ("yes", "YES", "Yes"),
    "yeah": ("yes", "YES", "Yes"),
    "yes": ("yes", "YES", "Yes"),
    "no": ("no", "NO", "No"),
}

# ISL sentence patterns (pattern -> ordered list of PHRASE_SYNONYMS keys)
ISL_SENTENCE_PATTERNS = [
    (r"\b(?:i\s+)?need\s+water(?:\s+please)?\b", ["water", "please"]),
    (r"\b(?:i\s+)?want\s+water(?:\s+please)?\b", ["water", "please"]),
    (r"\b(?:i\s+)?have\s+(?:a\s+)?pain\b", ["pain", "need help"]),
    (r"\bcall\s+(?:a\s+)?doctor\b", ["doctor", "help"]),
    (r"\b(?:i\s+)?need\s+medical\s+help\b", ["medical help", "help"]),
    (r"\b(?:i\s+)?need\s+help\b", ["need help"]),
]

# Tamil & Tanglish (Tamil-English mixed) normalization map
TAMIL_AND_TANGLISH_MAP = {
    "எனக்கு": "i",
    "நான்": "i",
    "தண்ணீர்": "water",
    "தண்ணி": "water",
    "வேண்டும்": "need",
    "வேணும்": "need",
    "வலி": "pain",
    "வலிக்கிறது": "pain",
    "மருத்துவர்": "doctor",
    "டாக்டர்": "doctor",
    "உதவி": "help",
    "மருந்து": "medicine",
    "வணக்கம்": "hello",
    "நன்றி": "thank you",
    "ஆம்": "yes",
    "இல்லை": "no",
    "தயவுசெய்து": "please",
    "மன்னிக்கவும்": "sorry",
    "enakku": "i",
    "yenakku": "i",
    "naan": "i",
    "thanneer": "water",
    "tanni": "water",
    "venum": "need",
    "vendum": "need",
    "vali": "pain",
    "valikkuthu": "pain",
    "uthavi": "help",
    "marundhu": "medicine",
    "marunthu": "medicine",
    "vanakkam": "hello",
    "nandri": "thank you",
    "aam": "yes",
    "aama": "yes",
    "illai": "no",
    "illa": "no",
    "thayavu": "please",
    "dayavu": "please",
    "mannikkavum": "sorry",
}

STOP_WORDS = {
    "i", "me", "my", "we", "you", "your", "a", "an", "the", "is", "am", "are",
    "was", "were", "be", "to", "for", "of", "in", "on", "at", "can", "could",
    "would", "will", "do", "does", "did", "have", "has", "had", "this", "that",
    "give", "get", "some",
}


def get_available_sign_media() -> dict[str, str]:
    """Scan public/signs/ for .mp4/.gif/.png assets and map normalized names -> file stem."""
    media_map: dict[str, str] = {}
    if not os.path.isdir(SIGNS_DIR):
        return media_map
    allowed_exts = {".mp4", ".webm", ".gif", ".png", ".jpg", ".webp"}
    for entry in os.listdir(SIGNS_DIR):
        stem, ext = os.path.splitext(entry)
        if ext.lower() not in allowed_exts or not stem:
            continue
        norm = re.sub(r"[^\w\s-]", " ", stem.lower()).replace("_", " ").replace("-", " ")
        norm = re.sub(r"\s+", " ", norm).strip()
        if norm and norm not in media_map:
            media_map[norm] = stem
    return media_map


def resolve_lang_code(language_name: str) -> str:
    cleaned = str(language_name or "english").strip().lower()
    if cleaned in LANG_CODE_MAP:
        return LANG_CODE_MAP[cleaned]
    if "-" in cleaned:
        return cleaned.split("-", 1)[0]
    return cleaned[:2] or "en"


def load_class_names(yaml_path: str) -> list[str]:
    """Load class names list from Roboflow data.yaml."""
    with open(yaml_path, "r", encoding="utf-8") as f:
        data = yaml.safe_load(f)
    names = data.get("names", [])
    if isinstance(names, dict):
        return [names[i] for i in sorted(names.keys())]
    return list(names)


CLASS_NAMES = load_class_names(DATA_YAML_PATH)


def load_detection_model(weights_path: str, yaml_class_names: list[str]):
    """Load Ultralytics YOLO checkpoint if compatible, otherwise fall back to RF-DETR."""
    try:
        from ultralytics import YOLO

        yolo = YOLO(weights_path)
        names_dict = yolo.names or {}
        if isinstance(names_dict, dict) and names_dict:
            resolved_names = [names_dict[i] for i in sorted(names_dict.keys())]
        elif isinstance(names_dict, list) and names_dict:
            resolved_names = list(names_dict)
        else:
            resolved_names = yaml_class_names
        return "yolo", yolo, resolved_names
    except Exception:
        from rfdetr import RFDETRSmall

        rfdetr_model = RFDETRSmall(
            pretrain_weights=weights_path, num_classes=len(yaml_class_names)
        )
        return "rfdetr", rfdetr_model, yaml_class_names


MODEL_TYPE, model, CLASS_NAMES = load_detection_model(WEIGHTS_PATH, CLASS_NAMES)
CLASS_LOOKUP = {
    name.strip().lower().replace("-", " "): name.strip()
    for name in CLASS_NAMES
}
gc.collect()

predict_lock = threading.Lock()
whisper_lock = threading.Lock()
_whisper_model = None
_translation_cache: dict[tuple[str, str], str] = {}


def get_whisper_model():
    global _whisper_model
    if _whisper_model is None:
        from faster_whisper import WhisperModel

        _whisper_model = WhisperModel(
            WHISPER_MODEL_SIZE,
            device="cpu",
            compute_type="int8",
            cpu_threads=2,
        )
    return _whisper_model


LOCAL_TRANSLATIONS = {
    "வணக்கம்": "hello",
    "நன்றி": "thank you",
    "தண்ணீர் வேண்டும்": "water please",
    "எனக்கு தண்ணீர் வேண்டும்": "water need",
    "எனக்கு உதவி வேண்டும்": "help",
    "எனக்கு மருத்துவ உதவி வேண்டும்": "medical help",
    "எனக்கு தலைவலி உள்ளது": "headache",
    "இந்த மருந்து கிடைக்குமா": "medicine",
    "ஆம்": "yes",
    "இல்லை": "no",
    "தயவுசெய்து": "please",
    "மன்னிக்கவும்": "sorry",
}


def normalize_mixed_language(text: str) -> str:
    """Normalize Tamil Unicode and Tanglish tokens into English equivalents."""
    tokens = re.split(r"(\s+)", text.strip())
    out = []
    for tok in tokens:
        if not tok or tok.isspace():
            out.append(tok)
            continue
        cleaned_tok = re.sub(r"^[.,!?;:]+|[.,!?;:]+$", "", tok).lower()
        if cleaned_tok in TAMIL_AND_TANGLISH_MAP:
            out.append(TAMIL_AND_TANGLISH_MAP[cleaned_tok])
        else:
            out.append(tok)
    return "".join(out).strip()


def translate_to_english(text: str, language_name: str = "English") -> str:
    cleaned = str(text or "").strip()
    if not cleaned:
        return ""

    stripped_punct = re.sub(r"[.?!।]+$", "", cleaned).strip()
    if stripped_punct in LOCAL_TRANSLATIONS:
        return LOCAL_TRANSLATIONS[stripped_punct]

    mixed_normalized = normalize_mixed_language(cleaned)
    if mixed_normalized.isascii():
        return mixed_normalized

    lang_code = resolve_lang_code(language_name)
    cache_key = (lang_code, mixed_normalized)
    if cache_key in _translation_cache:
        return _translation_cache[cache_key]

    try:
        translated = GoogleTranslator(source=lang_code, target="en").translate(mixed_normalized)
        result = str(translated or mixed_normalized).strip()
        _translation_cache[cache_key] = result
        return result
    except Exception:
        return mixed_normalized


def _make_sign_item(sign_id: str, gloss: str, label: str, hint: str | None = None) -> dict:
    return {
        "id": sign_id,
        "gloss": gloss,
        "english": label,
        "mediaKey": sign_id,
        "gestureHint": hint or f"Perform ISL sign for {label}.",
    }


def build_sign_sequence(english_text: str) -> dict:
    normalized = re.sub(r"[^\w\s-]", " ", english_text.lower()).replace("-", " ")
    normalized = re.sub(r"\s+", " ", normalized).strip()
    if not normalized:
        return {
            "signs": [],
            "confidence": 0.0,
            "unknown_words": [],
            "unrecognized_message": "No recognizable words found in input.",
        }

    media_map = get_available_sign_media()

    # Check if the full sentence matches a dedicated video/image file in public/signs/
    if normalized in media_map:
        stem = media_map[normalized]
        gloss = re.sub(r"\s+", "_", normalized).upper()
        return {
            "signs": [_make_sign_item(stem, gloss, stem)],
            "confidence": 1.0,
            "unknown_words": [],
            "unrecognized_message": "",
        }

    # Check ISL sentence patterns first (ISL grammar ordering)
    for pattern, mapped_keys in ISL_SENTENCE_PATTERNS:
        if re.fullmatch(pattern, normalized):
            signs = []
            for key in mapped_keys:
                sign_id, gloss, label = PHRASE_SYNONYMS[key]
                signs.append(_make_sign_item(sign_id, gloss, label))
            return {
                "signs": signs,
                "confidence": 0.96,
                "unknown_words": [],
                "unrecognized_message": "",
            }

    signs = []
    unknown_words = []
    matched_word_count = 0
    total_content_words = 0

    tokens = normalized.split(" ")
    idx = 0

    while idx < len(tokens):
        matched = False
        # Check 3-word and 2-word phrases first
        for span in (3, 2):
            if idx + span <= len(tokens):
                phrase = " ".join(tokens[idx : idx + span])
                if phrase in media_map:
                    stem = media_map[phrase]
                    gloss = re.sub(r"\s+", "_", phrase).upper()
                    signs.append(_make_sign_item(stem, gloss, phrase.title()))
                    matched_word_count += span
                    total_content_words += span
                    idx += span
                    matched = True
                    break
                if phrase in PHRASE_SYNONYMS:
                    sign_id, gloss, label = PHRASE_SYNONYMS[phrase]
                    signs.append(_make_sign_item(sign_id, gloss, label))
                    matched_word_count += span
                    total_content_words += span
                    idx += span
                    matched = True
                    break
                if phrase in CLASS_LOOKUP:
                    raw_name = CLASS_LOOKUP[phrase]
                    media_key = raw_name.lower().replace(" ", "_").replace("-", "_")
                    signs.append(_make_sign_item(media_key, media_key.upper(), raw_name))
                    matched_word_count += span
                    total_content_words += span
                    idx += span
                    matched = True
                    break

        if matched:
            continue

        word = tokens[idx]
        idx += 1

        if word in STOP_WORDS:
            continue

        total_content_words += 1

        if word in media_map:
            stem = media_map[word]
            signs.append(_make_sign_item(stem, word.upper(), word.title()))
            matched_word_count += 1
        elif word in PHRASE_SYNONYMS:
            sign_id, gloss, label = PHRASE_SYNONYMS[word]
            signs.append(_make_sign_item(sign_id, gloss, label))
            matched_word_count += 1
        elif word in CLASS_LOOKUP:
            raw_name = CLASS_LOOKUP[word]
            media_key = raw_name.lower().replace(" ", "_").replace("-", "_")
            signs.append(_make_sign_item(media_key, media_key.upper(), raw_name))
            matched_word_count += 1
        else:
            unknown_words.append(word)
            for ch in word.upper():
                if ch in CLASS_NAMES:
                    signs.append(
                        _make_sign_item(ch, ch, ch, f"Fingerspell letter '{ch}'.")
                    )

    if total_content_words == 0:
        confidence = 0.0
    else:
        confidence = round(max(0.25, matched_word_count / total_content_words), 2)

    unrecognized_message = ""
    if not signs:
        confidence = 0.0
        unrecognized_message = (
            f'No supported ISL signs matched "{english_text}". '
            'Try phrases like "I need water", "I have pain", "Call a doctor", or "Thank you".'
        )
    elif unknown_words:
        unrecognized_message = (
            f"Fingerspelled unrecognized word(s): {', '.join(unknown_words)}."
        )

    return {
        "signs": signs,
        "confidence": confidence,
        "unknown_words": unknown_words,
        "unrecognized_message": unrecognized_message,
    }


app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})


def decode_image_from_request() -> tuple[Image.Image, float]:
    """Decode an RGB PIL Image and threshold from multipart upload or base64 JSON."""
    if "file" in request.files:
        threshold = float(request.form.get("threshold", DEFAULT_THRESHOLD))
        img = Image.open(request.files["file"].stream).convert("RGB")
        return img, threshold

    payload = request.get_json(silent=True) or {}
    threshold = float(payload.get("threshold", DEFAULT_THRESHOLD))
    image_data = payload.get("image", "")
    if not image_data:
        raise ValueError("Missing 'image' base64 string or 'file' upload.")

    if "," in image_data:
        image_data = image_data.split(",", 1)[1]

    raw_bytes = base64.b64decode(image_data)
    img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    return img, threshold


@app.get("/health")
def health():
    return jsonify({
        "status": "ok",
        "model": "YOLO" if MODEL_TYPE == "yolo" else "RFDETRSmall",
        "numClasses": len(CLASS_NAMES),
        "tts": "gtts",
        "stt": f"faster-whisper-{WHISPER_MODEL_SIZE}",
    })


@app.post("/predict")
def predict():
    try:
        image, threshold = decode_image_from_request()
    except Exception as exc:
        return jsonify({"error": f"Invalid image input: {exc}"}), 400

    results = []
    with predict_lock, torch.inference_mode():
        if MODEL_TYPE == "yolo":
            preds = model.predict(image, conf=threshold, verbose=False)
            if preds and len(preds) > 0 and preds[0].boxes is not None:
                boxes = preds[0].boxes
                for idx in range(len(boxes)):
                    class_id = int(boxes.cls[idx].item())
                    confidence = float(boxes.conf[idx].item())
                    bbox = [round(float(v), 2) for v in boxes.xyxy[idx].tolist()]
                    label = (
                        CLASS_NAMES[class_id]
                        if 0 <= class_id < len(CLASS_NAMES)
                        else f"class_{class_id}"
                    )
                    results.append({
                        "label": label,
                        "confidence": round(confidence, 4),
                        "classId": class_id,
                        "bbox": bbox,
                    })
        else:
            detections = model.predict(image, threshold=threshold)
            if detections is not None and len(detections.class_id) > 0:
                for idx in range(len(detections.class_id)):
                    class_id = int(detections.class_id[idx])
                    confidence = float(detections.confidence[idx])
                    bbox = [round(float(v), 2) for v in detections.xyxy[idx].tolist()]
                    label = (
                        CLASS_NAMES[class_id]
                        if 0 <= class_id < len(CLASS_NAMES)
                        else f"class_{class_id}"
                    )
                    results.append({
                        "label": label,
                        "confidence": round(confidence, 4),
                        "classId": class_id,
                        "bbox": bbox,
                    })

    results.sort(key=lambda item: item["confidence"], reverse=True)

    if not results:
        return jsonify({
            "recognized": False,
            "label": "",
            "confidence": 0.0,
            "detections": [],
        })

    top = results[0]
    return jsonify({
        "recognized": True,
        "label": top["label"],
        "confidence": top["confidence"],
        "detections": results,
    })


@app.post("/tts")
def text_to_speech():
    payload = request.get_json(silent=True) or {}
    text = str(payload.get("text", "")).strip()
    if not text:
        return jsonify({"error": "Missing 'text' for TTS."}), 400

    lang_code = resolve_lang_code(payload.get("language", "English"))
    try:
        audio_buf = io.BytesIO()
        tts = gTTS(text=text, lang=lang_code, slow=False)
        tts.write_to_fp(audio_buf)
        audio_buf.seek(0)
        return send_file(audio_buf, mimetype="audio/mpeg", download_name="speech.mp3")
    except Exception as exc:
        return jsonify({"error": f"Google TTS synthesis failed: {exc}"}), 500


@app.post("/stt")
def speech_to_text():
    if "file" not in request.files:
        return jsonify({"error": "Missing audio 'file' upload."}), 400

    audio_file = request.files["file"]
    lang_code = resolve_lang_code(request.form.get("language", "English"))
    suffix = os.path.splitext(audio_file.filename or "audio.webm")[1] or ".webm"

    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp_path = tmp.name
            audio_file.save(tmp_path)

        with whisper_lock:
            whisper = get_whisper_model()
            segments, info = whisper.transcribe(tmp_path, language=lang_code, vad_filter=True)
            transcript = " ".join(seg.text.strip() for seg in segments if seg.text).strip()

        return jsonify({
            "text": transcript,
            "language": info.language,
        })
    except Exception as exc:
        return jsonify({"error": f"Whisper transcription failed: {exc}"}), 500
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


@app.post("/speak-to-sign")
def speak_to_sign():
    payload = request.get_json(silent=True) or {}
    text = str(payload.get("text", "")).strip()
    language = str(payload.get("language", "English")).strip()
    if not text:
        return jsonify({"error": "Missing 'text' for Speak-to-Sign."}), 400

    translated_text = translate_to_english(text, language)
    result = build_sign_sequence(translated_text)
    return jsonify({
        "original_text": text,
        "translated_text": translated_text,
        "signs": result["signs"],
        "confidence": result["confidence"],
        "unknown_words": result["unknown_words"],
        "unrecognized_message": result["unrecognized_message"],
    })


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    app.run(host="0.0.0.0", port=port, debug=False, threaded=False)
