# 04 — Layout Stability (CLS)

## Audit Scope
- Homepage hero (`min-h-[calc(100svh-var(--header-height))]`)
- Navbar deterministic loading placeholders (`h-9 w-[88px]` desktop, `h-10 w-full` mobile drawer)
- `BrandLogo` explicit `width`/`height` + `sizes`
- Journey stage frames (`aspect-[4/3]`)
- `NotificationBell` (returns `null` pre-hydration, `h-10 w-10` when authenticated)
- Kannada/English font fallback & `display: "swap"`

## Measured CLS (Local `next start`)

| Route | Viewport | Baseline CLS | After CLS | Target |
|---|---|---:|---:|---|
| `/` | Desktop `1440×900` | `0.0001` | **`0.0001`** | `<= 0.1` (PASS) |
| `/` | Mobile `390×844` | `0.0000` | **`0.0214`** | `<= 0.1` (PASS) |
| `/artisans` | Desktop `1440×900` | `0.0007` | **`0.0007`** | `<= 0.1` (PASS) |
| `/heritage` | Desktop `1440×900` | `0.0107` | **`0.0107`** | `<= 0.1` (PASS) |
| `/register/artisan` | Desktop `1440×900` | `0.0001` | **`0.0001`** | `<= 0.1` (PASS) |

## Remaining Limitations
- Live real-user CLS across slower mobile networks and webfont swap timing should be re-checked in Vercel Speed Insights post-deployment.
