# Design System — МАМЫР

## Концепция

**Industrial Minimalism** — сдержанный корпоративный каталог поставщика изоляционных материалов. Белый фон, зелёно-жёлтый фирменный акцент, строгая сетка, функциональные компоненты.

## Цвета

| Token | Value | Usage |
|-------|-------|-------|
| `--color-primary` | `#123D2E` | Бренд, навигация, заголовки |
| `--color-primary-hover` | `#0C3023` | Hover primary |
| `--color-accent` | `#F3C343` | Primary CTA |
| `--color-accent-hover` | `#E5B52F` | CTA hover |
| `--color-bg` | `#FFFFFF` | Основной фон |
| `--color-bg-secondary` | `#F4F5F1` | Вторичные секции |
| `--color-text` | `#202B26` | Основной текст |
| `--color-text-secondary` | `#5E6963` | Вторичный текст |
| `--color-border` | `#DDE2DC` | Разделители |
| `--color-success` | `#28784D` | В наличии |
| `--color-error` | `#B42318` | Ошибки / нет в наличии |
| `--color-warning` | `#8A6D1F` | Уточнить / on request |

Контраст primary text на белом и жёлтого CTA с тёмно-зелёным текстом рассчитан на WCAG AA.

## Типографика

- Шрифт: **Noto Sans** (400/500/600/700), поддержка казахских символов.
- Размеры в `rem` (база 16px).
- Desktop H1 2.5rem · H2 1.875rem · H3 1.375rem · Body 1rem–1.125rem.
- Mobile H1 1.75rem · H2 1.5rem · H3 1.125rem · Body 1rem.

## Сетка

- Max container: 1280px
- Desktop 12 / Tablet 8 / Mobile 4
- Gutters: 16px mobile, 24–32px tablet, 32–80px desktop
- Spacing scale: 4–80 (кратно 4)

## Радиусы

- Input: 4px
- Button: 6px
- Card: 6px
- Modal: 10px

## Кнопки

- **Primary**: accent bg + primary text, h 48–52px
- **Secondary**: border primary, transparent/white bg
- **Tertiary**: text link

## Компоненты

Header (utility + main + nav), Mega menu, Mobile nav + bottom bar, Product card, Category card, Filters, Chips, City modal, Request modal, Footer, Breadcrumbs, Stock badge, Empty state.

## Движение

Только короткие переходы opacity/transform ≤ 200ms. `prefers-reduced-motion: reduce` отключает анимации.
