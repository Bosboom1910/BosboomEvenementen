#!/bin/sh
# Pusht naar GitHub, wacht tot GitHub Pages klaar is en laat de fotolijst de pagina meteen opnieuw laden.
# Gebruik: ./deploy.sh   (de fotolijst moet bereikbaar zijn via adb; zet anders FRAME=ip:5555)
FRAME=${FRAME:-192.168.178.156:5555}
git push || exit 1
echo "Wachten op GitHub Pages..."
for i in $(seq 1 30); do
  status=$(gh api repos/Bosboom1910/BosboomEvenementen/pages/builds/latest --jq .status 2>/dev/null)
  [ "$status" = built ] && break
  sleep 5
done
[ "$status" = built ] || echo "GitHub Pages is nog niet klaar; de lijst herlaadt toch."
adb connect "$FRAME" >/dev/null 2>&1
# Het signaalbestand laat de root-bewaker op de lijst de kiosk-pagina opnieuw starten
adb -s "$FRAME" shell "su 0 touch /data/data/com.bosboom.kiosk/files/go" && echo "Fotolijst herlaadt." || echo "Fotolijst niet bereikbaar: die haalt de update vanzelf binnen 10 minuten op."
