# kaynak/

`hucre-src.js`: `kesif.html` sayfasındaki 3D robot hücresinin kaynağı. Derlenmiş hali kökteki `hucre.js`.

Derleme (three 0.187.0):

    npm i three@0.187.0 esbuild
    npx esbuild kaynak/hucre-src.js --bundle --minify --format=esm --target=es2020 --outfile=hucre.js --legal-comments=none

Değişince `kesif.html` içindeki `hucre.js?v=` değerini artır.
