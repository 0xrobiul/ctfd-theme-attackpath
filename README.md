# ![Attack Path](docs/banner.svg)

[![CTFd 3.8.9](https://img.shields.io/badge/CTFd-3.8.9-blue)](https://github.com/CTFd/CTFd/releases/tag/3.8.9)

An animated theme for [CTFd](https://github.com/CTFd/CTFd), with a challenge map, a live scoreboard with a podium, a countdown page before the event starts, and settings you can change from the admin panel.

Made by [0xRobiul](https://0xrobiul.me). Based on the CTFd core theme. Attack Path is not affiliated with or endorsed by CTFd.

| Home | Scoreboard |
|---|---|
| ![Home page](docs/screenshots/home.png) | ![Scoreboard with podium](docs/screenshots/scoreboard.png) |

[See all screenshots](#screenshots)

## Install

```bash
git clone https://github.com/0xrobiul/ctfd-theme-attackpath.git CTFd-path/CTFd/themes/attackpath
```

Replace `CTFd-path` with the folder where CTFd is installed. Then:

1. Restart CTFd, so it finds the new theme.
2. In the admin panel, open **Config → Theme**, choose `attackpath` and press **Update**.
3. Reload the page and open **Theme Settings** to pick your colors, animations and more.

There is nothing to build.

### Turn on compression (recommended)

CTFd's nginx only compresses HTML, not CSS and JavaScript. Changing that cuts the first visit from about 715 KB to 288 KB, so pages open faster on slow connections.

1. Open `CTFd-path/conf/nginx/http.conf` and find this line:

   ```nginx
   gzip on;
   ```

2. Add these three lines right below it:

   ```nginx
   gzip_proxied any;
   gzip_min_length 1024;
   gzip_types text/css text/javascript application/javascript application/json image/svg+xml;
   ```

3. Restart nginx from the `CTFd-path` folder:

   ```bash
   docker compose restart nginx
   ```

To check that it works, run this with your own address. It should print `Content-Encoding: gzip`:

```bash
curl -s -o /dev/null -D - -H "Accept-Encoding: gzip" http://localhost/themes/attackpath/static/manifest.json | grep -i content-encoding
```

If you use your own nginx instead of the one that comes with CTFd, add the same lines to its `server` block. You can skip this step if a CDN such as Cloudflare already compresses your site.

## Update

```bash
git -C CTFd-path/CTFd/themes/attackpath pull
```

Then restart CTFd.

## Features

| Area | What you get |
|---|---|
| **Challenges** | Grid, list and map views, search, filters, sorting, progress bar and an animation for correct flags |
| **Scoreboard** | Animated podium, automatic refresh, rank change arrows, brackets, search and full-screen mode |
| **Before the start** | Waiting page with a countdown in local time. The challenges open by themselves |
| **Home page** | Tagline, countdown, scrolling band and top five |
| **Everywhere** | Dark and light mode, search with Ctrl K, announcement bar, animated network background |

Individual and team modes are both supported. Animations follow the visitor's reduced motion setting, and admins can turn them down or off.

## Theme settings

| Group | Options |
|---|---|
| **Look** | Accent color, default color mode, animation level, network background |
| **Home page** | Tagline, image, scrolling band, top five |
| **Challenges** | Default view, toolbar, solve counts, window size, celebration |
| **Scoreboard** | Podium, refresh time |
| **Site** | Countdown, Ctrl K search, announcement bar, footer text, sounds |

## Screenshots

All screenshots use sample data.

### Challenges

| Grid view | List view |
|---|---|
| ![Challenges in grid view](docs/screenshots/challenges.png) | ![Challenges in list view](docs/screenshots/list.png) |
| **Map view** | **Challenge window** |
| ![Challenges in map view](docs/screenshots/map.png) | ![Open challenge with hints, file and flag field](docs/screenshots/challenge.png) |

### Event

| Before the start | Search with Ctrl K |
|---|---|
| ![Waiting page with countdown](docs/screenshots/waiting.png) | ![Search window over the challenges page](docs/screenshots/search.png) |
| **Notifications** | **Page not found** |
| ![Notifications page](docs/screenshots/notifications.png) | ![404 page](docs/screenshots/not-found.png) |

### Players and teams

| Profile | Team |
|---|---|
| ![Player profile](docs/screenshots/profile.png) | ![Team page with captain buttons](docs/screenshots/team.png) |
| **Users** | **Teams** |
| ![List of users](docs/screenshots/users.png) | ![List of teams](docs/screenshots/teams.png) |
| **Login** | **Register** |
| ![Login page](docs/screenshots/login.png) | ![Register page](docs/screenshots/register.png) |
| **Account settings** | **Theme Settings for admins** |
| ![Account settings page](docs/screenshots/settings.png) | ![Theme Settings window in the admin panel](docs/screenshots/theme-settings.png) |

### Light mode

| Home | Challenges |
|---|---|
| ![Home page in light mode](docs/screenshots/light-home.png) | ![Challenges in light mode](docs/screenshots/light-challenges.png) |
| **Scoreboard** |  |
| ![Scoreboard in light mode](docs/screenshots/light-scoreboard.png) |  |

### On a phone

| Home | Challenges | Scoreboard |
|---|---|---|
| ![Home page on a phone](docs/screenshots/mobile-home.png) | ![Challenges on a phone](docs/screenshots/mobile-challenges.png) | ![Scoreboard on a phone](docs/screenshots/mobile-scoreboard.png) |

## Customize the code

Most changes only need **Theme Settings**. To edit the theme itself, install Node.js, then run this in the theme folder:

```bash
npm install
npm run build
```

| Path | Contents |
|---|---|
| `templates/` | Pages |
| `templates/config.html` | Theme Settings form |
| `assets/scss/attackpath/_tokens.scss` | Colors |
| `assets/js/attackpath/network.js` | Animated network |
| `assets/js/challenges.js` | Challenge views and filters |

## License

[Apache License 2.0](LICENSE). Derived from the CTFd core theme, copyright CTFd LLC, and modified.

Archivo, IBM Plex Mono and Font Awesome keep their own licenses, in [`licenses`](licenses).
