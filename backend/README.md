# SimuladosPro - Backend OCR Engine (Python)

Este é o motor de processamento em tempo real do cartão resposta para o SimuladosPro, extraído para um serviço próprio (Microsserviço) para retirar do FrontEnd a carga computacional, permitindo escalar através de servidores de alta potência.

### Tecnologias Usadas
- **Python 3.9+**
- **FastAPI**: Servidor API assíncrono hiperveloz.
- **OpenCV (`cv2`)**: Biblioteca de Visão Computacional C++ em binding Python para Warp Perspective e processamento de Contraste local (Adaptive Threshold).
- **Numpy**: Matrizes e recortes.

## Como Iniciar

1. Certifique-se de que tenha **Python instalado**.
2. Abra o terminal nesta pasta (`backend/`) e crie um ambiente virtual (recomendado):
```bash
python -m venv venv
# No Windows:
venv\Scripts\activate
# No Linux/Mac:
source venv/bin/activate
```
3. Instale os requerimentos:
```bash
pip install -r requirements.txt
```
4. Inicie o servidor:
```bash
python main.py
```

## Como Consumir (FrontEnd)

Faça uma chamada `POST` para `http://localhost:8000/api/scan`. Você pode enviar:

**Opção 1 (Multipart File):**
```javascript
const formData = new FormData();
formData.append("file", fileObject);
formData.append("question_count", "90");

fetch("http://localhost:8000/api/scan", {
    method: "POST",
    body: formData
}).then(...)
```

**Opção 2 (Base64 string):**
```javascript
const formData = new FormData();
formData.append("base64_image", canvas.toDataURL("image/jpeg"));
formData.append("question_count", "90");

fetch("http://localhost:8000/api/scan", {
    method: "POST",
    body: formData
}).then(...)
```

## Retorno

```json
{
  "success": true,
  "data": {
    "barcodePayload": null,
    "barcodeSyncOk": false,
    "answers": [
      { "questionNumber": 1, "selected": "A" },
      { "questionNumber": 2, "selected": "NULL" },
      { "questionNumber": 3, "selected": "INVALID" }
    ],
    "confidence": 0.95
  }
}
```
