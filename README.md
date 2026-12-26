# Portfolio website

My portfolio: [kaustubhk28.github.io](https://kaustubhk28.github.io)

Plain HTML, CSS and JavaScript, with no framework, build step or tracking.

The chart at the top shows the real stars above Philadelphia right now, or above any of 2,728 cities on any night from 1900 to 2050. `sky.js` works out where each of 1,289 stars, the Moon and five planets is, and draws them the way a planisphere does. The stars agree with the US Naval Observatory's positions to within half a degree, and the Moon and planets agree with NASA's to within a third of a degree.

| File | What it is |
| --- | --- |
| `index.html` | Every page, each one a section |
| `pages.js` | Shows one section at a time |
| `style.css` | The design |
| `sky.js` | The star chart |
| `stars.js` | Star positions, brightness and colour, and the constellations |
| `cities.js` | Cities and their time zones, loaded only when someone picks one |
| `skills.js` | The skills map. To add a tool or project, edit `WORK` and `PLACES` at the top |

To run it, start a web server in this folder and open http://localhost:8000:

```
python -m http.server 8000
```

Star data and fonts are credited in [CREDITS.md](CREDITS.md).
