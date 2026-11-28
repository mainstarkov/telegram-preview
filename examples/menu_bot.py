"""Small aiogram example for checking menu navigation in Telegram Preview."""
from aiogram import Router, F
from aiogram.filters import CommandStart
from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup

router = Router()

main_menu = InlineKeyboardMarkup(inline_keyboard=[
    [InlineKeyboardButton(text="Каталог", callback_data="catalog")],
    [InlineKeyboardButton(text="Помощь", callback_data="help")],
])


@router.message(CommandStart())
async def start(message):
    await message.answer("Выберите раздел.", reply_markup=main_menu)


@router.callback_query(F.data == "catalog")
async def catalog(query):
    menu = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="Доставка", callback_data="delivery")],
        [InlineKeyboardButton(text="В меню", callback_data="home")],
    ])
    await query.message.edit_text("Каталог открыт. Что хотите узнать?", reply_markup=menu)
    await query.answer()


@router.callback_query(F.data == "delivery")
async def delivery(query):
    await query.message.edit_text("Доставка занимает 2–4 дня.", reply_markup=InlineKeyboardMarkup(
        inline_keyboard=[[InlineKeyboardButton(text="Назад в каталог", callback_data="catalog")]],
    ))
    await query.answer()


@router.callback_query(F.data == "help")
async def help_menu(query):
    await query.message.edit_text("Здесь можно посмотреть каталог и условия доставки.", reply_markup=InlineKeyboardMarkup(
        inline_keyboard=[[InlineKeyboardButton(text="В меню", callback_data="home")]],
    ))
    await query.answer()


@router.callback_query(F.data == "home")
async def home(query):
    await query.message.edit_text("Выберите раздел.", reply_markup=main_menu)
    await query.answer()
