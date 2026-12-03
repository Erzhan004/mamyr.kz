"""Rebuild standalone UTF-8 pages from shared fragments (no runtime includes)."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def read(path):
    return (ROOT / path).read_text(encoding="utf-8").strip()


def component(name):
    return read(f"components/{name}.html")


def link(route, label, cls="link"):
    return f'<a class="{cls}" href="{route}.html">{label}</a>'


def grid(hook, columns=4):
    return f'<div class="grid grid-{columns}" data-{hook}></div>'


def section(title, content, more="", key=""):
    attr = f' data-i18n="{key}"' if key else ""
    return f'<section class="section section--tight"><div class="section__head"><h2{attr}>{title}</h2>{more}</div>{content}</section>'


def heading(title, hook="", parents=(), desc=""):
    crumbs = [link("index", "Главная")] + list(parents) + [f'<span aria-current="page" data-crumb-current>{title}</span>']
    sep = '<span class="breadcrumbs__sep" aria-hidden="true">/</span>'
    return f'<div class="page-head"><nav class="breadcrumbs" aria-label="Хлебные крошки">{sep.join(crumbs)}</nav><h1 {hook}>{title}</h1>' + (f'<p class="page-head__meta">{desc}</p>' if desc else "") + "</div>"


request = '<button type="button" class="btn btn--primary" data-open-request data-i18n="actions.getConsultation">Получить консультацию</button>'
facts = '<div class="facts-strip">' + "".join(
    f'<div class="facts-strip__item"><strong class="facts-strip__value">{value}</strong><span class="facts-strip__label">{label}</span></div>'
    for value, label in [("1996", "Год основания"), ("11 городов", "Филиалы и региональные склады"), ("Поставка по РК", "Со склада на ваш объект")]
) + "</div>"
help_strip = f'<section class="help-strip"><div><h2 data-i18n="home.helpTitle">Нужна помощь с выбором?</h2><p data-i18n="home.helpText">Расскажите о вашем объекте — поможем подобрать материал и рассчитать количество.</p></div>{request}</section>'

pages = {}


def page(route, title, description, body):
    pages[route] = title, description, body


page("index", "Изоляционные материалы в Казахстане", "Каталог ГК МАМЫР: тепло-, гидро- и звукоизоляция, подбор по области применения и филиалы в Казахстане.", """
<section class="hero"><div class="hero__content"><h1 data-i18n="home.heroTitle">Мы храним тепло вашего дома</h1>
<p data-i18n="home.heroSubtitle">Тепло-, гидро- и звукоизоляционные материалы с поставкой по всему Казахстану.</p>
<div class="hero__actions"><a class="btn btn--primary" href="catalog.html" data-i18n="actions.goToCatalog">Перейти в каталог</a><button type="button" class="link" data-open-request data-i18n="actions.helpChoose">Помогите подобрать материал</button></div></div>
<div class="hero__media"><img src="assets/images/insulation-layers.svg" alt="Послойная схема изоляционной конструкции" width="960" height="480"></div></section>
""" + section("Категории товаров", grid("home-categories", 6), link("catalog", "Весь каталог →"), "home.categories")
     + section("Подбор по области применения", grid("home-applications"), link("applications", "Все области →"), "home.applicationsTitle")
     + facts + section("Наши производители", grid("home-brands"), link("brands", "Все производители →"), "home.brandsTitle")
     + section("Филиалы МАМЫР", '<div class="branches-preview" data-home-cities></div>', link("contacts", "Адреса и контакты →"), "home.branchesTitle") + help_strip)

page("catalog", "Каталог продукции", "Выберите категорию изоляционных материалов или подберите продукцию по типу конструкции.",
     heading("Каталог продукции", desc="Выберите группу материалов или найдите товар по названию и артикулу.") +
     '<p class="section__head">' + link("search", "Поиск по каталогу →") + "</p>" + grid("catalog-grid", 6) +
     section("Подбор по области применения", grid("catalog-apps")))
page("category", "Товары категории", "Фильтры по свойствам и производителю, сортировка и региональные предложения.",
     heading("Товары категории", "data-category-title", [link("catalog", "Каталог")]) + """
<div class="filters-mobile-bar"><button type="button" class="btn btn--secondary" data-open-filters aria-controls="filters-sheet">Фильтры <span data-filter-count hidden></span></button></div>
<div class="layout-split"><aside class="filters-desktop"><form class="filters" data-filters-desktop onsubmit="return false"></form></aside>
<div><div class="results-toolbar"><strong data-results-count aria-live="polite"></strong><label>Сортировка <select class="select" data-sort>
<option value="default">По умолчанию</option><option value="priceAsc">Сначала дешевле</option><option value="priceDesc">Сначала дороже</option><option value="name">По названию</option></select></label></div>
<div class="active-filters" data-active-filters></div><div class="grid grid-3" data-product-grid></div></div></div>
<div class="filters-sheet" id="filters-sheet" role="dialog" aria-modal="true" aria-labelledby="filters-title">
<div class="filters-sheet__head"><h2 id="filters-title">Фильтры</h2><button class="btn btn--icon" data-close-filters aria-label="Закрыть" type="button">×</button></div>
<form class="filters-sheet__body" data-filters-mobile onsubmit="return false"></form><div class="filters-sheet__foot"><button class="btn btn--primary" data-apply-filters type="button">Применить фильтры</button></div></div>""")
page("product", "Карточка товара", "Описание, характеристики, документы и условия поставки изоляционного материала.",
     heading("Карточка товара", "data-product-title", [link("catalog", "Каталог"), '<a href="catalog.html" data-crumb-category-link><span data-crumb-category>Категория</span></a>']) + """
<div class="layout-product"><div class="product-gallery"><button class="product-gallery__main" type="button" data-gallery-main aria-label="Открыть изображение товара"></button><div class="product-gallery__thumbs" data-gallery-thumbs></div></div>
<div class="product-buybox stack"><p class="product-buybox__brand" data-product-brand></p><p data-product-article></p>
<button type="button" class="city-trigger" data-open-city>Город: <span data-product-city>Выберите город</span></button>
<div class="product-buybox__price" data-product-price></div><div data-product-stock></div>
<p class="text-caption">Цена и наличие указаны для демонстрации.</p><button class="btn btn--primary" type="button" data-request-product>Запросить предложение</button></div></div>
<div class="accordion section"><details open><summary>Описание</summary><p class="accordion__content" data-product-description></p></details>
<details open><summary>Характеристики</summary><div class="accordion__content"><table class="specs-table" aria-label="Характеристики товара"><tbody data-product-specs></tbody></table></div></details>
<details><summary>Документы</summary><div class="accordion__content" data-product-docs></div></details>
<details><summary>Доставка</summary><p class="accordion__content">Доступны самовывоз и доставка по Казахстану. <a class="link" href="delivery.html">Условия получения</a></p></details></div>
<div class="sticky-cta"><strong data-sticky-price>Цена по запросу</strong><button class="btn btn--primary" type="button" data-request-product>Оставить заявку</button></div>""")
page("search", "Поиск по каталогу", "Найдите товары по наименованию, бренду или артикулу.", heading("Поиск по каталогу") + """
<form class="cluster" role="search" action="search.html"><label class="sr-only" for="catalog-query">Название или артикул</label>
<input class="input" type="search" id="catalog-query" name="q" placeholder="Название или артикул" data-search-page-input><button class="btn btn--primary">Найти</button></form>
<section class="section"><div class="section__head"><h2>Результаты <span data-search-query></span></h2><span data-search-count></span></div>
<div class="active-filters" data-search-categories></div><div class="grid grid-4" data-search-grid></div>
<div class="empty-state" data-search-empty hidden><h2>Ничего не найдено</h2><p>Введите название материала или проверьте артикул.</p><a class="btn btn--secondary" href="catalog.html">Открыть каталог</a></div></section>""")
page("applications", "Области применения", "Подбор изоляции для кровли, фасада, стен, пола и инженерных систем.",
     heading("Области применения", desc="Выберите конструкцию, для которой подбираете материалы.") + grid("applications-grid"))
page("application", "Материалы для конструкции", "Решения для выбранной конструкции: группы материалов и подходящие товары.",
     heading("Материалы для конструкции", "data-app-title", [link("applications", "Области применения")]) +
     '<div class="layout-product"><div class="card-app__media" data-app-media></div><p class="text-body-lg" data-app-desc></p></div>' +
     section("Категории материалов", grid("app-categories")) + section("Подходящие товары", grid("app-products")))
page("brands", "Производители", "Бренды изоляционных материалов в каталоге МАМЫР.",
     heading("Производители", desc="Откройте страницу производителя, чтобы увидеть его материалы.") +
     '<label class="field section__head">Поиск производителя<input class="input" type="search" placeholder="Название бренда" data-brands-search></label>' + grid("brands-grid"))
page("brand", "Производитель", "Сведения о производителе, категории и товары бренда.",
     heading("Производитель", "data-brand-title", [link("brands", "Производители")]) + '<p class="text-body-lg" data-brand-desc></p>' +
     section("Категории бренда", grid("brand-categories")) + section("Продукция", grid("brand-products")))
page("about", "О компании", "История ГК МАМЫР с 1996 года, сеть представительств и ассортимент материалов.",
     heading("О компании") + '<p class="text-body-lg">С 1996 года группа компаний МАМЫР поставляет тепло-, гидро- и звукоизоляционные материалы для строительства в Казахстане.</p>' +
     section("От склада до объекта", '<p>Филиалы и региональные склады работают в 11 городах. Компания поставляет материалы по Казахстану и помогает частным заказчикам, торговым точкам и строительным организациям подобрать изоляцию и рассчитать её количество.</p>') + facts +
     section("Материалы и производители", '<p>В ассортименте — каменная и стеклянная вата, экструдированный пенополистирол, мембраны, техническая изоляция и комплектующие. Среди представленных марок — URSA, BASWOOL, ЭКОВЕР, IZOTERM, ТЕХНОНИКОЛЬ, ПЕНОПЛЭКС, Misot-Flex, Изоспан и Armacell.</p>', link("brands", "К производителям →")) +
     '<p class="text-caption">Источник: <a class="link" href="https://mamyr.kz/">официальный сайт ГК МАМЫР</a>.</p>')
page("contacts", "Контакты и филиалы", "Единый контактный центр МАМЫР и адреса филиалов по городам Казахстана.",
     heading("Контакты и филиалы") + section("Единый контактный центр", '<div class="cluster"><a class="btn btn--primary" href="tel:+77087088811">+7 (708) 708 88 11</a><a class="btn btn--secondary" href="https://wa.me/77087088811">WhatsApp</a><a class="link" href="mailto:info@mamyr.kz">info@mamyr.kz</a></div>') +
     section("Филиалы по городам", '<div class="active-filters" data-city-chips></div>' + grid("branches-grid", 3)) +
     '<div class="map-placeholder"><p>Здесь будет карта филиалов. Адрес и ссылку на маршрут можно найти в карточке филиала.</p></div>')
page("branch", "Филиал МАМЫР", "Адрес филиала, график работы, телефон и маршрут.",
     heading("Филиал МАМЫР", "data-branch-title", [link("contacts", "Контакты и филиалы")]) + """
<div class="layout-product"><section class="card-branch stack"><h2>Контакты филиала</h2><dl class="stack">
<div><dt>Город</dt><dd data-branch-city></dd></div><div><dt>Адрес</dt><dd data-branch-address></dd></div>
<div><dt>График работы</dt><dd data-branch-hours></dd></div><div><dt>Телефон</dt><dd><a class="link" data-branch-phone></a></dd></div>
<div><dt>Электронная почта</dt><dd><a class="link" data-branch-email href="mailto:info@mamyr.kz">info@mamyr.kz</a></dd></div></dl></section>
<section class="stack"><h2>Как добраться</h2><div class="map-placeholder" data-branch-map></div><a class="btn btn--secondary" data-branch-route target="_blank" rel="noopener">Открыть на карте</a></section></div>""")
page("certificates", "Сертификаты и документы", "Демонстрационный реестр документов с поиском по производителю и категории продукции.",
     heading("Сертификаты и документы", desc="Здесь показаны демонстрационные документы. Действующие сертификаты уточняйте у менеджера.") + """
<div class="grid grid-3"><label class="field">Производитель<select class="select" data-docs-brand></select></label>
<label class="field">Категория<select class="select" data-docs-category></select></label><label class="field">Поиск документа<input class="input" data-docs-search type="search" placeholder="Название документа"></label></div>
<div class="stack section" data-docs-list aria-live="polite"></div>""")
page("delivery", "Доставка и самовывоз", "Самовывоз со склада или поставка на объект в Казахстане. Условия согласуются с менеджером.",
     heading("Доставка и самовывоз") +
     section("Самовывоз", '<p>Выберите ближайший филиал и уточните у менеджера наличие нужного материала и время выдачи. Перед поездкой согласуйте склад и объём заказа.</p>', link("contacts", "Найти филиал →")) +
     section("Доставка по Казахстану", '<p>Сообщите менеджеру населённый пункт, адрес объекта, перечень материалов и количество. Стоимость и сроки доставки согласуются индивидуально до подтверждения поставки.</p>') + request)
page("calculator", "Калькулятор Изоспан", "Место для официального модуля Изоспан. В демонстрационной версии расчёт не выполняется.",
     heading("Калькулятор Изоспан") + '<section class="empty-state"><h2>Модуль расчёта Изоспан</h2><p>На этом месте будет официальный калькулятор производителя. В мокапе модуль не подключён и расчёты не выполняются.</p></section>' + section("Как подобрать материал сейчас", '<p>Укажите тип конструкции и её размеры при обращении в филиал. Менеджер поможет выбрать мембрану и уточнить количество рулонов.</p>', link("contacts", "Связаться с филиалом →")))
page("privacy", "Политика конфиденциальности", "Как демонстрационный мокап обрабатывает введённые данные и сохраняет настройки браузера.",
     heading("Политика конфиденциальности") +
     section("Демонстрационные заявки", '<p>Форма предназначена для проверки интерфейса. Используйте вымышленные имя, номер телефона и комментарий. При отправке заявка формируется в браузере и выводится в консоли разработчика, но не направляется в CRM или менеджеру.</p>') +
     section("Настройки браузера", '<p>Выбранные город и язык сохраняются локально, чтобы при следующем открытии сайта не выбирать их заново. Удалить настройки можно, очистив данные сайта в браузере.</p>') +
     '<p>Вопросы компании можно направить на <a class="link" href="mailto:info@mamyr.kz">info@mamyr.kz</a>. Этот текст описывает только работу мокапа.</p>')
page("404", "Страница не найдена", "Запрошенной страницы нет. Вернитесь на главную или продолжите поиск в каталоге.",
     heading("Страница не найдена") + '<section class="empty-state"><h2>Ошибка 404</h2><p>Возможно, ссылка устарела или в адресе есть опечатка.</p><div class="cluster">' + link("index", "На главную", "btn btn--primary") + link("catalog", "В каталог", "btn btn--secondary") + "</div></section>")


def build():
    sprite = read("assets/icons/sprite.svg").replace('<svg ', '<svg aria-hidden="true" focusable="false" stroke="currentColor" fill="none" stroke-width="1.75" ', 1)
    header, menu, footer, bottom, dialogs = map(component, ["header", "mobile-menu", "footer", "bottom-nav", "dialogs"])
    scripts = "\n".join(f'<script src="assets/js/{s}.js"></script>' for s in "store data i18n modal city forms filters search ui pages app".split())
    for route, (title, desc, content) in pages.items():
        styles = ["tokens", "reset", "base", "layout", "components"] + (["pages/home"] if route == "index" else [])
        css = "\n".join(f'<link rel="stylesheet" href="assets/css/{s}.css">' for s in styles)
        body_class = ' class="has-sticky-cta"' if route == "product" else ""
        html = f"""<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} — МАМЫР</title>
<meta name="description" content="{desc}">
{css}
<style>@media (min-width:1024px){{ .header-actions > .btn--icon {{ display: none !important; }} }}</style>
</head>
<body data-page="{'home' if route == 'index' else route}"{body_class}>
{sprite}
<a class="skip-link" href="#main">Перейти к содержимому</a>
{header}
{menu}
<main id="main" class="site-main page container" tabindex="-1">
{content}
</main>
{footer}
{bottom}
{dialogs}
{scripts}
</body>
</html>
"""
        (ROOT / f"{route}.html").write_bytes(html.encode("utf-8"))
    print(f"Built {len(pages)} static pages.")


if __name__ == "__main__":
    build()
