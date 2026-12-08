# apolenkov.github.io

Personal page of Alexander Polenkov: a password-protected profile deck and open articles.
Site: <https://apolenkov.github.io>.

![Public article on the personal site showing how a task reaches review and merge](docs/media/demo.gif)

This repository holds only the published build. `index.html` is a
[StatiCrypt](https://github.com/robinmoisson/staticrypt) ciphertext; without the password a visitor
sees the login form and nothing else. Search engines are asked not to index the deck (`robots.txt`
and a `noindex` meta tag).

Two pages are open to everyone and to search engines: the article <https://apolenkov.github.io/open-source/> and the course map <https://apolenkov.github.io/ai-pdlc-learning/>, which is published from its own repository.

The deck source is private. Its build script generates the published pages, so do not edit them by hand.

CI checks the published files: the deck stays ciphertext with `noindex`, `robots.txt` opens only the two
public pages, and the article loads nothing from outside. Run it with Node.js 26:
`node --test .github/scripts/check-site.test.ts` ([source](.github/scripts/check-site.test.ts)).

© 2026 apolenkov. Все права защищены.
