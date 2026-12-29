# Adarsh Tayde | Portfolio City

## Open on your PC

Extract the whole ZIP. Double-click **Adarsh-Portfolio-City.html** and open it in Chrome, Edge or Firefox. The city works offline. External links and demo sites require internet access.

## Edit the site

Open the extracted folder in VS Code. The editable site lives in **dist**.

- **data.js** contains all the stops, portfolio details and links.
- **app.js** handles navigation, route planning, the map, dialogs and projection.
- **style.css** controls layout, type and colors.
- **index.html** contains the page, header, accessibility labels and controls.
- **town/** includes the pre-rendered Blender artwork and the car's 32 orientations.

For a live local preview on Windows, open PowerShell in the extracted folder. With Python 3 installed, run the following command.

```powershell
py -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8000/ and refresh after edits. Press Ctrl+C to stop. You can also use VS Code Live Server on dist/index.html. To recreate the standalone HTML after changing any files, run `py make_offline.py` from the extracted folder.

To host this as a static site, upload the contents of **dist** keeping its folder structure. Review personal contact details before publishing publicly.

## Driving

Drive along the road grid with WASD or arrow keys. On a phone, hold a direction button. The roads run diagonally on screen. A turn between intersections guides you to a nearby junction. Click any named building or its label to ride there and open its details. Clicking a road moves the car there. Use the City map or press M to choose from all 13 destinations. Click your portrait for About, use E to visit a nearby stop, R to return to the start and Esc to close or cancel. Zoom with the wheel or the plus and minus buttons.

## Optional 3D artwork

The website uses an isometric camera with 3D assets rendered ahead of time for browsers without WebGL. No modelling software is needed to run the site. The optional **models/city.py** script builds the geometry in Blender 4.3. Run these commands from the extracted folder if you want to regenerate the artwork. Blender must be on PATH. Only the last packaging step requires Pillow.

```powershell
blender -b -t 6 -P models/city.py -- school college nit intel triangle hub flow iris photo chat hydro awards skills park
$env:CAR = "1"
blender -b -t 6 -P models/city.py
Remove-Item Env:CAR
py -m pip install Pillow
py models/pack.py
py make_offline.py
```

The fonts Nunito, Fredoka and Poppins are covered by the included SIL Open Font Licenses.
