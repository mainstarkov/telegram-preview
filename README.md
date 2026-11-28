# Telegram Preview

Браузерный просмотр Telegram-ботов по публичному GitHub-репозиторию. Введите ссылку на корень репозитория. Страница загрузит до 24 подходящих файлов Go, Python, JavaScript или TypeScript и покажет распознанные команды, кнопки и вызовы. Код анализируется как текст, поэтому токен Telegram и установка зависимостей самого бота не нужны.

[Открыть Telegram Preview](https://mainstarkov.github.io/telegram-preview/)

## Что можно попробовать

- **Шпион** — набор, выбор секретной карточки, обсуждение и голосование в демо-комнате.
- **Учебные карточки** — команды `/card` и `/answer`.
- **EZText** — пример распознавания, просмотр демо-баланса и сценарий команды `/key`.

Подготовленные сценарии можно пройти полностью. Для aiogram предпросмотр также восстанавливает меню с заданными в коде текстом, InlineKeyboardMarkup и переходами по F.data. Динамические ответы, внешние сервисы и состояние реального бота не воспроизводятся.

## Скачать и запустить

Нужен Python 3 для статического сервера. Для клонирования установите Git. Можно также скачать [ZIP](https://github.com/mainstarkov/telegram-preview/archive/refs/heads/main.zip) и открыть распакованную папку.

macOS и Linux:

```sh
git clone https://github.com/mainstarkov/telegram-preview.git
cd telegram-preview
python3 -m http.server 8000 --bind 127.0.0.1
```

Windows PowerShell:

```powershell
git clone https://github.com/mainstarkov/telegram-preview.git
Set-Location .\telegram-preview
py -3 -m http.server 8000 --bind 127.0.0.1
```

Откройте http://127.0.0.1:8000. Для загрузки исходников нужны интернет и публичный репозиторий. Сайт читает данные через GitHub API или публичный снимок jsDelivr.
