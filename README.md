See docs (https://docs.google.com/document/d/18p9fWeb9C9yG7lH_CrjG5Va4Rhr5I16xl1rFoCpCO30/edit?usp=sharing)

When it's hosted, set `NODE_ENV=production` so login cookies are only sent over HTTPS, and set `TRUST_PROXY` to the number of proxies in front of the server (usually 1) so login limits count each visitor separately.
