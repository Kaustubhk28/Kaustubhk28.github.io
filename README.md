# Portfolio website

My portfolio: [kaustubhk28.github.io](https://kaustubhk28.github.io)

Plain HTML, CSS and JavaScript, with no framework, build step or tracking.

The chart at the top shows the real stars above Philadelphia. `sky.js` works out where each of 1,103 stars is for the current time and draws them the way a planisphere does. I checked its positions against the US Naval Observatory's, and they agree to within half a degree.

| File | What it is |
| --- | --- |
| `index.html` | The page |
| `style.css` | The design |
| `sky.js` | The star chart |
| `stars.js` | Star positions, brightness and colour, and the constellations |
| `skills.js` | The skills map. To add a tool or project, edit `WORK` and `PLACES` at the top |
| `flow.js` | The data moving through the pipeline diagrams |

To run it, start a web server in this folder and open http://localhost:8000:

```
python -m http.server 8000
```

Star data and fonts are credited in [CREDITS.md](CREDITS.md).
