# Decision telemetry

59048 games, 5362328 decisions (telemetry schema 1). Sim v13, hard bot, seed 1.

> Descriptive association only: win rates in games where a card was used a given way, with 95% Wilson intervals. They are not the value of the card or of the choice (no counterfactual comparison yet; ROADMAP §5 steps 3 and 5). A slice from fewer than 20 games shows only its count ("thin").

Stages: early turns 1–4, middle turns 5–8, late turn 9+. Ahead / even / behind: the acting player's Gig count against the rival's when the decision was made. "Not chosen": share of the turns (attacks, for reactions) in which the use was legal but not taken.

Measured: games 59048, recordsPerGame 90.8, rawBytesPerGame 59376.9, aggregateBytesPerGame 13150.0, mergedBytes 2585992, seconds 4851.6.

## Addin' Trash — 968 games, 21% won, 44598 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Muamar Reyes: El Capitán | ability | 1287 | 21% (18–24) n=764 | 3607 → 1287 | 64% | 89 / 313 / 885 | 40% (35–46) n=341 | 14% (9–19) n=176 | 5% (4–8) n=478 |
| Viktor Vektor: You Might Feel a Little Pinch | attacked | 1230 | 24% (21–28) n=581 | 1520 → 1137 | 25% | 172 / 598 / 460 | 40% (34–46) n=240 | 29% (23–36) n=190 | 18% (15–23) n=391 |
| Viktor Vektor: You Might Feel a Little Pinch | played | 1085 | 22% (19–25) n=743 | 1238 → 1065 | 14% | 598 / 252 / 235 | 28% (23–33) n=367 | 21% (16–26) n=295 | 11% (7–15) n=243 |
| Augmented Negotiators | played | 1050 | 22% (19–25) n=733 | 1698 → 1011 | 40% | 396 / 342 / 312 | 32% (28–38) n=321 | 18% (14–23) n=266 | 13% (10–18) n=300 |
| Trauma Team Operatives | attacked | 1048 | 25% (21–28) n=521 | 1135 → 974 | 14% | 1 / 321 / 726 | 50% (42–58) n=152 | 47% (37–58) n=85 | 17% (14–21) n=404 |
| Trauma Team Operatives | played | 974 | 21% (18–24) n=698 | 1302 → 954 | 27% | 34 / 591 / 349 | 33% (28–38) n=303 | 20% (15–27) n=154 | 11% (8–15) n=371 |
| Secondhand Bombus | played | 957 | 23% (20–26) n=689 | 2364 → 914 | 61% | 266 / 401 / 290 | 33% (28–38) n=362 | 18% (13–24) n=182 | 10% (7–15) n=255 |
| Mandibular Upgrade | sold | 870 | 21% (18–24) n=649 | 1101 → 870 | 21% | 474 / 214 / 182 | 26% (22–32) n=281 | 18% (14–24) n=247 | 14% (10–19) n=218 |
| Cyberpsychosis | sold | 812 | 20% (17–24) n=623 | 2326 → 812 | 65% | 140 / 324 / 348 | 28% (23–34) n=262 | 22% (15–30) n=124 | 14% (10–18) n=347 |
| The Heist | sold | 791 | 22% (19–25) n=610 | 1692 → 791 | 53% | 274 / 335 / 182 | 34% (29–41) n=247 | 17% (12–23) n=179 | 13% (10–17) n=284 |
| Safety Override | sold | 785 | 20% (17–23) n=597 | 1733 → 785 | 55% | 277 / 309 / 199 | 30% (25–36) n=245 | 15% (10–21) n=171 | 13% (10–18) n=282 |
| River Ward: Detective on the Hunt | called | 760 | 22% (19–25) n=760 | 760 → 760 | 0% | 443 / 199 / 118 | 29% (25–34) n=384 | 16% (12–21) n=251 | 11% (7–18) n=125 |
| Muamar Reyes: El Capitán | called | 720 | 19% (17–22) n=720 | 720 → 720 | 0% | 453 / 177 / 90 | 26% (22–31) n=360 | 13% (9–18) n=236 | 13% (8–20) n=124 |
| Dum Dum: Maelstrom Triggerman | called | 701 | 20% (17–23) n=701 | 701 → 701 | 0% | 457 / 153 / 91 | 27% (23–32) n=375 | 14% (10–19) n=232 | 9% (4–16) n=94 |
| River Ward: Detective on the Hunt | ability | 680 | 21% (17–24) n=485 | 3617 → 680 | 81% | 55 / 147 / 478 | 41% (35–48) n=194 | 18% (12–27) n=104 | 7% (5–11) n=273 |

(31 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23121 | 13% | 0 / 1284 / 5480 / 10924 / 5373 / 60 |
| react | 5265 | 60% | 0 / 2326 / 2807 / 132 / 0 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3147 | 35% | 200 / 578 / 1145 / 1204 / 20 / 0 |
| gigValue/adjust | 2047 | 29% | 0 / 1 / 36 / 243 / 1377 / 390 |
| unit/equip | 1924 | 79% | 143 / 476 / 1208 / 97 / 0 / 0 |
| mulligan | 968 | 21% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/muamarCall | 941 | 68% | 0 / 941 / 0 / 0 / 0 / 0 |
| unit/pump | 716 | 66% | 308 / 258 / 147 / 3 / 0 / 0 |
| unit/protect | 699 | 64% | 340 / 245 / 112 / 2 / 0 / 0 |
| card/playFree | 686 | 84% | 461 / 127 / 97 / 1 / 0 / 0 |
| card/trash | 608 | 53% | 0 / 608 / 0 / 0 / 0 / 0 |
| card/defeatGear | 161 | 89% | 0 / 107 / 54 / 0 / 0 / 0 |
| card/discard | 160 | 81% | 13 / 104 / 43 / 0 / 0 / 0 |
| card/search | 144 | 72% | 57 / 59 / 28 / 0 / 0 / 0 |
| unit/sacrifice | 61 | 90% | 48 / 9 / 4 / 0 / 0 / 0 |
| yesno/playFree | 57 | 100% | 0 / 57 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 12 | 42% | 0 / 12 / 0 / 0 / 0 / 0 |
| yesno/draw | 7 | 100% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 4254 attacks. Reacted to 1598 (deck won 20% (17–22) n=835): stole 482, stoleNothing 2, attackerGone 42, targetGone 823, bothGone 177, noneGone 72. Let 2656 resolve (21% (18–24) n=831): stole 2096, stoleNothing 49, attackerGone 16, targetGone 410, bothGone 82, noneGone 3. Choices: call 621, endReact 3162, block 1018, ability 252, play 212.

## Alt + V + Del — 968 games, 37% won, 42236 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1511 | 41% (37–45) n=623 | 1857 → 1374 | 26% | 134 / 587 / 790 | 63% (57–68) n=260 | 51% (44–57) n=200 | 36% (32–41) n=453 |
| Yorinobu Arasaka: Steel Dragon | played | 983 | 38% (35–42) n=696 | 1173 → 983 | 16% | 0 / 325 / 658 | 68% (61–74) n=196 | 50% (41–60) n=105 | 26% (23–30) n=486 |
| V: Streetkid | attacked | 974 | 32% (29–36) n=605 | 1194 → 974 | 18% | 125 / 286 / 563 | 50% (44–56) n=268 | 49% (39–58) n=103 | 21% (17–25) n=356 |
| 6th Street Recruits | played | 974 | 38% (35–42) n=715 | 1521 → 967 | 36% | 571 / 201 / 202 | 46% (41–51) n=345 | 38% (32–43) n=300 | 26% (20–33) n=192 |
| Johnny Silverhand: Never Stop Fighting | attacked | 956 | 44% (39–49) n=384 | 683 → 642 | 6% | 0 / 147 / 809 | 71% (64–77) n=166 | 64% (53–74) n=75 | 32% (26–38) n=247 |
| All is Lost | sold | 930 | 38% (34–42) n=669 | 1269 → 930 | 27% | 471 / 218 / 241 | 49% (44–55) n=297 | 35% (29–41) n=249 | 26% (21–32) n=251 |
| Industrial Assembly | sold | 857 | 34% (30–38) n=653 | 1682 → 857 | 49% | 244 / 368 / 245 | 41% (35–47) n=237 | 41% (34–48) n=205 | 24% (20–29) n=323 |
| Meredith Stout: Stone Cold Corpo | played | 823 | 35% (31–39) n=616 | 2294 → 800 | 65% | 279 / 255 / 289 | 53% (46–60) n=183 | 28% (23–34) n=246 | 26% (22–32) n=285 |
| Meredith Stout: Stone Cold Corpo | attacked | 800 | 41% (36–45) n=466 | 1596 → 749 | 53% | 71 / 187 / 542 | 75% (68–81) n=172 | 38% (30–47) n=128 | 23% (19–29) n=279 |
| V: Streetkid | called | 747 | 38% (35–42) n=747 | 747 → 747 | 0% | 307 / 256 / 184 | 48% (43–52) n=440 | 30% (22–39) n=111 | 21% (16–27) n=196 |
| Mantis Blades | sold | 740 | 37% (33–40) n=589 | 1061 → 740 | 30% | 439 / 126 / 175 | 42% (36–48) n=255 | 36% (30–42) n=249 | 25% (19–32) n=161 |
| Nocturne OP55 N1 | sold | 734 | 38% (34–42) n=572 | 1981 → 734 | 63% | 176 / 311 / 247 | 50% (43–56) n=227 | 32% (25–40) n=135 | 32% (26–37) n=278 |
| Yorinobu Arasaka: Steel Dragon | attacked | 733 | 48% (43–53) n=441 | 747 → 679 | 9% | 0 / 0 / 733 | 82% (75–87) n=180 | 74% (64–82) n=84 | 32% (27–38) n=282 |
| Alt Cunningham: Soulkiller Architect | called | 724 | 37% (34–41) n=724 | 724 → 724 | 0% | 291 / 263 / 170 | 45% (40–49) n=459 | 27% (19–37) n=99 | 22% (17–29) n=166 |
| Johnny Silverhand: Rocking Renegade | called | 716 | 38% (35–42) n=716 | 716 → 716 | 0% | 293 / 264 / 159 | 47% (43–52) n=443 | 22% (15–31) n=108 | 23% (17–30) n=165 |

(33 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1636 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24570 | 10% | 0 / 1944 / 6073 / 8565 / 7626 / 362 |
| gig/steal | 4280 | 26% | 216 / 511 / 1684 / 1842 / 27 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3077 | 66% | 0 / 2131 / 938 / 8 / 0 / 0 |
| card/search | 1068 | 71% | 529 / 250 / 225 / 60 / 4 / 0 |
| mulligan | 968 | 38% | 0 / 968 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 872 | 7% | 0 / 48 / 226 / 83 / 108 / 407 |
| card/playFree | 867 | 81% | 0 / 374 / 485 / 8 / 0 / 0 |
| unit/lagAttack | 534 | 84% | 77 / 160 / 292 / 5 / 0 / 0 |
| unit/equip | 450 | 84% | 58 / 124 / 227 / 41 / 0 / 0 |
| unit/defeat | 428 | 58% | 77 / 86 / 173 / 92 / 0 / 0 |
| mode/mode | 340 | 100% | 0 / 0 / 340 / 0 / 0 / 0 |
| card/playFromTrash | 314 | 70% | 156 / 101 / 57 / 0 / 0 / 0 |
| card/freePlay | 239 | 72% | 0 / 83 / 148 / 8 / 0 / 0 |
| unit/pump | 97 | 71% | 54 / 15 / 27 / 1 / 0 / 0 |
| unit/sacrifice | 78 | 81% | 50 / 13 / 15 / 0 / 0 / 0 |
| card/discard | 69 | 48% | 11 / 17 / 40 / 1 / 0 / 0 |
| yesno/draw | 50 | 100% | 0 / 50 / 0 / 0 / 0 / 0 |
| card/defeat | 49 | 90% | 37 / 8 / 4 / 0 / 0 / 0 |
| mode/foolOnTheHill | 11 | 55% | 0 / 11 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 2815 attacks. Reacted to 961 (deck won 32% (29–36) n=634): stole 355, stoleNothing 1, attackerGone 13, targetGone 543, bothGone 49. Let 1854 resolve (37% (34–41) n=681): stole 1288, stoleNothing 14, attackerGone 12, targetGone 492, bothGone 48. Choices: call 503, block 541, endReact 2017, play 16.

## BBG Cunningham Econ — 968 games, 52% won, 48819 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Jacked-In Voodoo Boy | played | 1265 | 53% (49–56) n=803 | 1866 → 1181 | 37% | 503 / 389 / 373 | 65% (61–69) n=535 | 38% (32–44) n=248 | 28% (22–36) n=172 |
| Jacked-In Voodoo Boy | attacked | 1214 | 55% (51–59) n=607 | 1201 → 1030 | 14% | 139 / 428 / 647 | 68% (63–72) n=416 | 53% (45–61) n=145 | 35% (29–41) n=240 |
| Alt Cunningham: Soulkiller Architect | ability | 1145 | 46% (42–49) n=707 | 3031 → 1119 | 63% | 10 / 281 / 854 | 66% (61–71) n=411 | 45% (37–54) n=131 | 14% (10–18) n=337 |
| Psycho Squad | attacked | 1120 | 57% (53–61) n=512 | 1215 → 1039 | 14% | 117 / 460 / 543 | 70% (65–75) n=309 | 59% (52–66) n=177 | 44% (38–50) n=234 |
| Pepe Najarro: Working Doubles | attacked | 1026 | 59% (54–63) n=481 | 1088 → 967 | 11% | 99 / 426 / 501 | 74% (69–79) n=300 | 59% (51–67) n=149 | 43% (37–50) n=219 |
| Peace Offering | sold | 886 | 52% (48–56) n=650 | 1471 → 886 | 40% | 422 / 196 / 268 | 66% (61–71) n=327 | 46% (40–53) n=246 | 29% (23–36) n=186 |
| Floor It | sold | 879 | 53% (49–57) n=646 | 1501 → 879 | 41% | 381 / 231 / 267 | 66% (61–71) n=336 | 44% (37–50) n=241 | 37% (30–44) n=176 |
| Hanako Arasaka: Daughter of the Emperor | ability | 850 | 40% (36–44) n=533 | 2899 → 850 | 71% | 20 / 237 / 593 | 60% (54–65) n=290 | 28% (21–37) n=117 | 11% (8–15) n=263 |
| Psycho Squad | played | 849 | 55% (52–59) n=661 | 1234 → 840 | 32% | 328 / 288 / 233 | 67% (62–72) n=364 | 48% (42–54) n=256 | 36% (28–45) n=130 |
| Mox Inciters | played | 811 | 53% (49–57) n=624 | 1747 → 766 | 56% | 140 / 355 / 316 | 65% (60–70) n=333 | 48% (41–56) n=159 | 32% (26–39) n=201 |
| Pepe Najarro: Working Doubles | played | 791 | 53% (50–57) n=627 | 1267 → 785 | 38% | 289 / 258 / 244 | 66% (61–71) n=347 | 46% (40–53) n=210 | 27% (20–34) n=150 |
| Chrome Reverie | sold | 775 | 54% (50–58) n=616 | 1451 → 775 | 47% | 365 / 197 / 213 | 62% (57–67) n=342 | 52% (45–58) n=196 | 32% (25–40) n=145 |
| Trust No One | sold | 761 | 54% (50–58) n=580 | 1338 → 761 | 43% | 326 / 169 / 266 | 68% (62–73) n=274 | 49% (43–56) n=230 | 33% (26–40) n=160 |
| Jackie Welles: Pour One Out For Me | called | 731 | 52% (49–56) n=731 | 731 → 731 | 0% | 267 / 344 / 120 | 64% (60–68) n=502 | 33% (26–41) n=144 | 16% (10–26) n=85 |
| Alt Cunningham: Soulkiller Architect | called | 706 | 54% (50–58) n=706 | 706 → 706 | 0% | 246 / 360 / 100 | 62% (57–66) n=505 | 35% (27–44) n=116 | 34% (25–45) n=85 |

(28 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23806 | 7% | 0 / 1920 / 5981 / 10196 / 5535 / 174 |
| gig/steal | 4123 | 37% | 345 / 901 / 1894 / 959 / 24 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2629 | 57% | 0 / 1715 / 901 / 13 / 0 / 0 |
| gigValue/adjust | 2389 | 18% | 0 / 61 / 662 / 954 / 607 / 105 |
| unit/bottomdeck | 1782 | 77% | 1160 / 318 / 302 / 2 / 0 / 0 |
| card/search | 1738 | 60% | 0 / 411 / 1327 / 0 / 0 / 0 |
| card/discard | 1378 | 51% | 185 / 534 / 618 / 39 / 2 / 0 |
| mulligan | 968 | 21% | 0 / 968 / 0 / 0 / 0 / 0 |
| gig/swapGive | 850 | 38% | 36 / 72 / 434 / 307 / 1 / 0 |
| gig/swapTake | 850 | 30% | 52 / 88 / 383 / 315 / 12 / 0 |
| card/playFromTrash | 788 | 66% | 350 / 231 / 190 / 17 / 0 / 0 |
| unit/mustAttack | 657 | 64% | 289 / 217 / 149 / 2 / 0 / 0 |
| card/freePlay | 526 | 63% | 0 / 154 / 308 / 63 / 1 / 0 |
| unit/weaken | 469 | 68% | 161 / 184 / 122 / 2 / 0 / 0 |
| yesno/discardFor | 465 | 99% | 0 / 465 / 0 / 0 / 0 / 0 |
| unit/ready | 458 | 100% | 0 / 304 / 154 / 0 / 0 / 0 |
| gigValue/setGig | 312 | 9% | 0 / 2 / 23 / 34 / 69 / 184 |
| unit/cantAttack | 311 | 54% | 97 / 118 / 95 / 1 / 0 / 0 |
| mode/mode | 222 | 93% | 0 / 15 / 207 / 0 / 0 / 0 |
| unit/sacrifice | 97 | 92% | 70 / 21 / 6 / 0 / 0 / 0 |
| unit/call | 95 | 100% | 0 / 36 / 59 / 0 / 0 / 0 |
| card/discardForNothing | 13 | 0% | 0 / 7 / 3 / 3 / 0 / 0 |
| mode/foolOnTheHill | 11 | 45% | 0 / 11 / 0 / 0 / 0 / 0 |
| yesno/draw | 9 | 100% | 0 / 9 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 2352 attacks. Reacted to 996 (deck won 46% (42–50) n=671): stole 374, stoleNothing 1, attackerGone 11, targetGone 571, bothGone 39. Let 1356 resolve (51% (47–55) n=567): stole 925, stoleNothing 11, attackerGone 5, targetGone 353, bothGone 62. Choices: block 497, call 533, endReact 1488, play 111.

## BBG Draw and Wipe — 968 games, 50% won, 50323 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Jacked-In Voodoo Boy | played | 1420 | 51% (47–54) n=849 | 1901 → 1321 | 31% | 675 / 389 / 356 | 66% (62–70) n=502 | 38% (33–43) n=348 | 17% (12–23) n=173 |
| Jacked-In Voodoo Boy | attacked | 1322 | 53% (49–57) n=609 | 1239 → 1123 | 9% | 203 / 533 / 586 | 70% (66–75) n=387 | 49% (42–56) n=195 | 33% (28–39) n=272 |
| Maman Brigitte: Spirit of Death | played | 1089 | 53% (49–56) n=757 | 1923 → 1083 | 44% | 380 / 393 / 316 | 69% (64–73) n=400 | 43% (38–49) n=282 | 30% (24–36) n=221 |
| Delamain: Rideshare AI | played | 1053 | 47% (44–51) n=726 | 2634 → 982 | 63% | 261 / 410 / 382 | 63% (58–67) n=424 | 35% (29–41) n=245 | 20% (15–27) n=181 |
| Peace Offering | sold | 1011 | 49% (46–53) n=716 | 1500 → 1011 | 33% | 497 / 239 / 275 | 65% (60–70) n=349 | 43% (38–49) n=275 | 28% (22–34) n=217 |
| Maman Brigitte: Spirit of Death | attacked | 994 | 56% (52–60) n=554 | 1197 → 929 | 22% | 0 / 497 / 497 | 76% (71–81) n=287 | 58% (50–65) n=151 | 39% (34–45) n=289 |
| Chrome Reverie | sold | 928 | 52% (48–56) n=672 | 1502 → 928 | 38% | 435 / 226 / 267 | 67% (62–71) n=356 | 37% (31–44) n=228 | 36% (29–43) n=196 |
| Trust No One | sold | 895 | 50% (46–54) n=650 | 1426 → 895 | 37% | 364 / 213 / 318 | 70% (64–75) n=283 | 44% (38–50) n=250 | 29% (24–36) n=234 |
| Lizzy Wizzy: Delicate Weapon | played | 872 | 49% (45–53) n=647 | 2742 → 861 | 69% | 62 / 389 / 421 | 71% (66–76) n=334 | 44% (37–52) n=153 | 26% (21–32) n=269 |
| Nocturne OP55 N1 | sold | 840 | 50% (47–54) n=643 | 1943 → 840 | 57% | 259 / 269 / 312 | 67% (61–72) n=325 | 43% (36–50) n=189 | 29% (23–35) n=222 |
| Placide: Voodoo Sentinel | played | 799 | 48% (44–52) n=655 | 991 → 799 | 19% | 0 / 0 / 799 | 79% (73–83) n=248 | 52% (42–63) n=86 | 29% (25–34) n=374 |
| Judy Álvarez: Braindance Maestro | ability | 786 | 45% (41–49) n=557 | 3019 → 786 | 74% | 47 / 262 / 477 | 66% (61–71) n=318 | 35% (27–44) n=116 | 15% (11–20) n=226 |
| Jackie Welles: Pour One Out For Me | called | 772 | 49% (46–53) n=772 | 772 → 772 | 0% | 296 / 378 / 98 | 63% (58–67) n=422 | 39% (33–45) n=241 | 23% (16–32) n=109 |
| Hanako Arasaka: Daughter of the Emperor | called | 742 | 50% (47–54) n=742 | 742 → 742 | 0% | 252 / 393 / 97 | 65% (61–70) n=421 | 35% (29–41) n=214 | 23% (16–32) n=107 |
| Judy Álvarez: Braindance Maestro | called | 727 | 50% (46–53) n=727 | 727 → 727 | 0% | 254 / 376 / 97 | 62% (58–67) n=404 | 36% (30–43) n=219 | 29% (21–38) n=104 |

(24 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23914 | 9% | 0 / 1928 / 5860 / 9813 / 5988 / 325 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3607 | 33% | 299 / 546 / 1608 / 1143 / 11 / 0 |
| gigValue/adjust | 2830 | 29% | 0 / 105 / 921 / 1165 / 576 / 63 |
| unit/bottomdeck | 2292 | 71% | 1280 / 502 / 506 / 4 / 0 / 0 |
| card/discard | 2285 | 49% | 254 / 788 / 1093 / 150 / 0 / 0 |
| card/search | 1772 | 55% | 0 / 387 / 1385 / 0 / 0 / 0 |
| unit/pump | 1553 | 54% | 342 / 500 / 678 / 33 / 0 / 0 |
| react | 1481 | 57% | 0 / 1112 / 369 / 0 / 0 / 0 |
| gig/swapGive | 1103 | 36% | 43 / 68 / 641 / 347 / 4 / 0 |
| gig/swapTake | 1046 | 36% | 110 / 162 / 445 / 317 / 12 / 0 |
| mulligan | 968 | 38% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/freePlay | 795 | 58% | 0 / 227 / 446 / 120 / 2 / 0 |
| yesno/discardFor | 684 | 100% | 0 / 684 / 0 / 0 / 0 / 0 |
| yesno/addToHand | 502 | 100% | 0 / 502 / 0 / 0 / 0 / 0 |
| unit/weaken | 314 | 71% | 144 / 108 / 61 / 1 / 0 / 0 |
| mode/mode | 286 | 90% | 0 / 31 / 255 / 0 / 0 / 0 |
| gigValue/setGig | 283 | 16% | 0 / 3 / 23 / 29 / 60 / 168 |
| unit/cantAttack | 270 | 62% | 100 / 99 / 70 / 1 / 0 / 0 |
| unit/spend | 175 | 70% | 78 / 58 / 39 / 0 / 0 / 0 |
| unit/call | 119 | 100% | 0 / 47 / 72 / 0 / 0 / 0 |
| unit/sacrifice | 87 | 93% | 55 / 18 / 14 / 0 / 0 / 0 |
| card/discardForNothing | 58 | 0% | 0 / 22 / 32 / 4 / 0 / 0 |
| yesno/draw | 17 | 94% | 0 / 17 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 9 | 56% | 0 / 9 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 1408 attacks. Reacted to 603 (deck won 44% (40–49) n=473): stole 258, stoleNothing 1, targetGone 329, bothGone 15. Let 805 resolve (42% (37–47) n=405): stole 541, stoleNothing 3, targetGone 248, bothGone 13. Choices: endReact 839, block 286, call 356.

## Collectors Campus Friendly #1: V / Wakako / Rogue (BBY) — 968 games, 50% won, 40205 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| V: Corporate Exile | attacked | 1475 | 49% (46–53) n=787 | 1597 → 1475 | 8% | 98 / 608 / 769 | 64% (60–68) n=505 | 50% (43–58) n=161 | 35% (30–40) n=313 |
| Psycho Squad | attacked | 1389 | 54% (50–58) n=578 | 1512 → 1265 | 16% | 205 / 554 / 630 | 67% (62–72) n=337 | 51% (45–57) n=263 | 47% (41–53) n=264 |
| MaxTac Suppression Team | attacked | 1059 | 55% (51–59) n=498 | 1126 → 978 | 13% | 0 / 408 / 651 | 71% (66–76) n=319 | 66% (57–73) n=122 | 39% (33–45) n=224 |
| Jacked-In Voodoo Boy | played | 1054 | 49% (46–53) n=742 | 1908 → 986 | 48% | 533 / 253 / 268 | 62% (57–66) n=459 | 31% (26–37) n=240 | 27% (20–35) n=126 |
| Wakako Okada: Peace and Harmony | ability | 960 | 43% (39–47) n=610 | 2793 → 960 | 66% | 23 / 182 / 755 | 64% (59–68) n=389 | 18% (13–25) n=143 | 8% (5–12) n=236 |
| Psycho Squad | played | 937 | 53% (49–57) n=680 | 1807 → 925 | 49% | 506 / 231 / 200 | 61% (56–66) n=374 | 50% (44–55) n=309 | 31% (23–41) n=108 |
| MaxTac Suppression Team | played | 820 | 50% (46–54) n=635 | 1931 → 820 | 58% | 225 / 331 / 264 | 63% (58–68) n=339 | 45% (38–52) n=208 | 32% (26–39) n=185 |
| V: Corporate Exile | Go Solo (self-paid 809) | 809 | 48% (45–52) n=809 | 1021 → 809 | 21% | 101 / 419 / 289 | 61% (56–65) n=432 | 37% (29–46) n=119 | 33% (27–38) n=258 |
| Zetatech Faceplate | sold | 809 | 50% (46–53) n=612 | 1527 → 809 | 47% | 288 / 263 / 258 | 62% (56–67) n=330 | 43% (36–50) n=185 | 30% (24–37) n=188 |
| Nocturne OP55 N1 | sold | 781 | 50% (46–54) n=605 | 1961 → 781 | 60% | 222 / 318 / 241 | 60% (55–66) n=334 | 47% (39–55) n=154 | 29% (23–36) n=184 |
| Rogue Amendiares: Preem Solo | attacked | 751 | 49% (44–53) n=516 | 835 → 751 | 10% | 0 / 79 / 672 | 69% (64–74) n=273 | 72% (61–81) n=79 | 25% (20–31) n=242 |
| V: Corporate Exile | called | 747 | 50% (46–53) n=747 | 747 → 747 | 0% | 231 / 325 / 191 | 58% (54–62) n=490 | 32% (25–41) n=130 | 35% (28–44) n=127 |
| Rogue Amendiares: Preem Solo | called | 728 | 52% (49–56) n=728 | 728 → 728 | 0% | 204 / 355 / 169 | 62% (58–66) n=508 | 32% (24–41) n=115 | 30% (22–39) n=105 |
| Jacked-In Voodoo Boy | attacked | 721 | 51% (46–56) n=444 | 733 → 650 | 11% | 179 / 257 / 285 | 65% (59–70) n=283 | 35% (27–45) n=102 | 29% (22–36) n=156 |
| Wakako Okada: Peace and Harmony | called | 696 | 49% (45–52) n=696 | 696 → 696 | 0% | 195 / 319 / 182 | 60% (55–64) n=455 | 29% (22–37) n=129 | 27% (19–36) n=112 |

(29 more card uses in the JSON report.)

Legal but never taken: Rogue Amendiares: Preem Solo (Legend play, legal in 1542 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23541 | 5% | 0 / 2313 / 6181 / 9604 / 5348 / 95 |
| gig/steal | 4637 | 37% | 483 / 931 / 1966 / 1243 / 14 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 1534 | 20% | 0 / 23 / 113 / 216 / 950 / 232 |
| mode/mode | 1037 | 77% | 0 / 881 / 156 / 0 / 0 / 0 |
| react | 1018 | 51% | 0 / 513 / 504 / 1 / 0 / 0 |
| mulligan | 968 | 37% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/bottomdeck | 891 | 79% | 589 / 132 / 165 / 5 / 0 / 0 |
| unit/weaken | 853 | 70% | 366 / 276 / 209 / 2 / 0 / 0 |
| card/search | 821 | 54% | 0 / 162 / 659 / 0 / 0 / 0 |
| card/discard | 376 | 64% | 12 / 181 / 169 / 14 / 0 / 0 |
| unit/equip | 217 | 74% | 107 / 42 / 64 / 4 / 0 / 0 |
| card/defeatGear | 147 | 70% | 0 / 114 / 33 / 0 / 0 / 0 |
| unit/sacrifice | 108 | 93% | 82 / 18 / 8 / 0 / 0 / 0 |
| unit/cantAttack | 102 | 68% | 52 / 29 / 21 / 0 / 0 / 0 |
| unit/call | 40 | 100% | 0 / 7 / 33 / 0 / 0 / 0 |
| yesno/draw | 14 | 100% | 0 / 14 / 0 / 0 / 0 / 0 |
| card/discardForNothing | 12 | 0% | 0 / 8 / 4 / 0 / 0 / 0 |
| mode/foolOnTheHill | 12 | 33% | 0 / 12 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 5 | 0% | 0 / 5 / 0 / 0 / 0 / 0 |

Reaction windows: 987 attacks. Reacted to 482 (deck won 41% (36–46) n=422): stole 359, stoleNothing 6, attackerGone 11, targetGone 83, bothGone 23. Let 505 resolve (44% (39–50) n=289): stole 389, stoleNothing 4, targetGone 105, bothGone 7. Choices: call 456, endReact 517, play 45.

## Collectors Campus Friendly #2: Smasher / V / Saburo (RRG) — 968 games, 66% won, 41862 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Animals Wrecker | attacked | 1170 | 75% (71–79) n=508 | 1148 → 1082 | 6% | 0 / 327 / 843 | 92% (88–95) n=271 | 80% (71–86) n=109 | 69% (64–74) n=346 |
| Pepe Najarro: Working Doubles | attacked | 1075 | 68% (64–72) n=497 | 1286 → 987 | 23% | 116 / 428 / 531 | 86% (81–90) n=247 | 67% (60–73) n=178 | 62% (56–67) n=300 |
| Synapse Burnout | sold | 921 | 66% (62–70) n=671 | 1265 → 921 | 27% | 515 / 214 / 192 | 74% (69–78) n=333 | 60% (54–66) n=267 | 61% (54–67) n=197 |
| 6th Street Recruits | attacked | 836 | 73% (68–77) n=408 | 1048 → 801 | 24% | 100 / 318 / 418 | 88% (83–92) n=213 | 74% (66–80) n=137 | 65% (59–71) n=222 |
| Yorinobu Arasaka: Steel Dragon | played | 821 | 72% (68–75) n=632 | 1064 → 821 | 23% | 0 / 355 / 466 | 87% (82–90) n=230 | 76% (67–83) n=96 | 64% (59–68) n=388 |
| Peace Offering | sold | 817 | 65% (61–68) n=623 | 1640 → 817 | 50% | 333 / 302 / 182 | 73% (68–78) n=299 | 64% (57–71) n=183 | 53% (47–60) n=245 |
| Animals Wrecker | played | 795 | 70% (66–73) n=629 | 1103 → 795 | 28% | 0 / 581 / 214 | 80% (75–85) n=255 | 71% (62–78) n=113 | 62% (56–67) n=323 |
| MaxTac AV | attacked | 777 | 72% (67–77) n=364 | 888 → 745 | 16% | 0 / 385 / 392 | 83% (78–88) n=234 | 79% (69–87) n=82 | 67% (60–73) n=190 |
| Memory Relapse | sold | 762 | 68% (64–72) n=582 | 2459 → 762 | 69% | 102 / 319 / 341 | 79% (73–83) n=257 | 69% (61–76) n=126 | 59% (53–65) n=288 |
| Adam Smasher: Ender of Legends | called | 744 | 67% (64–70) n=744 | 744 → 744 | 0% | 289 / 224 / 231 | 77% (73–81) n=502 | 56% (47–65) n=118 | 38% (30–47) n=124 |
| V: Streetkid | attacked | 743 | 52% (48–57) n=458 | 886 → 743 | 16% | 92 / 227 / 424 | 70% (64–75) n=275 | 54% (42–65) n=69 | 35% (29–42) n=206 |
| Yorinobu Arasaka: Steel Dragon | attacked | 733 | 82% (78–85) n=449 | 733 → 682 | 7% | 0 / 0 / 733 | 96% (93–98) n=260 | 87% (78–93) n=84 | 70% (64–75) n=232 |
| Pepe Najarro: Working Doubles | played | 732 | 66% (63–70) n=576 | 1670 → 723 | 57% | 385 / 155 / 192 | 78% (72–82) n=245 | 60% (54–66) n=271 | 53% (45–62) n=135 |
| V: Streetkid | called | 723 | 66% (63–69) n=723 | 723 → 723 | 0% | 295 / 229 / 199 | 71% (67–75) n=480 | 63% (52–72) n=91 | 51% (43–59) n=152 |
| Bonnie and Clyde | sold | 713 | 68% (64–72) n=557 | 2804 → 713 | 75% | 75 / 263 / 375 | 82% (76–86) n=230 | 68% (60–76) n=126 | 57% (51–63) n=286 |

(27 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1788 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23024 | 8% | 0 / 2068 / 6119 / 8739 / 5901 / 197 |
| gig/steal | 6015 | 30% | 391 / 940 / 2805 / 1859 / 20 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2290 | 65% | 0 / 1564 / 720 / 6 / 0 / 0 |
| unit/defeat | 1063 | 66% | 363 / 310 / 382 / 8 / 0 / 0 |
| mulligan | 968 | 21% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 929 | 63% | 311 / 301 / 267 / 48 / 2 / 0 |
| card/playFree | 773 | 78% | 0 / 253 / 492 / 28 / 0 / 0 |
| unit/equip | 556 | 82% | 75 / 164 / 279 / 38 / 0 / 0 |
| gigValue/adjust | 545 | 5% | 0 / 16 / 119 / 14 / 78 / 318 |
| gig/swapGive | 510 | 31% | 0 / 23 / 393 / 94 / 0 / 0 |
| gig/swapTake | 402 | 51% | 97 / 135 / 107 / 58 / 5 / 0 |
| unit/ready | 254 | 94% | 0 / 217 / 37 / 0 / 0 / 0 |
| unit/spend | 207 | 67% | 81 / 76 / 50 / 0 / 0 / 0 |
| gigValue/setGig | 180 | 12% | 0 / 0 / 6 / 22 / 38 / 114 |
| unit/sacrifice | 122 | 92% | 81 / 26 / 13 / 2 / 0 / 0 |
| card/discard | 85 | 52% | 23 / 25 / 35 / 2 / 0 / 0 |
| unit/pump | 42 | 64% | 10 / 19 / 13 / 0 / 0 / 0 |
| yesno/draw | 10 | 100% | 0 / 10 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 38% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 7 | 14% | 0 / 7 / 0 / 0 / 0 / 0 |

Reaction windows: 2128 attacks. Reacted to 750 (deck won 62% (58–66) n=562): stole 345, stoleNothing 1, attackerGone 39, targetGone 321, bothGone 44. Let 1378 resolve (67% (63–71) n=585): stole 1024, stoleNothing 10, attackerGone 11, targetGone 275, bothGone 58. Choices: endReact 1498, call 450, play 38, block 304.

## Collectors Campus Friendly #3: Smasher / River / Viktor (RYY) — 968 games, 51% won, 45425 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Rockn' Rockerboy | attacked | 1503 | 58% (54–62) n=557 | 1465 → 1385 | 5% | 0 / 688 / 815 | 74% (69–79) n=334 | 62% (54–70) n=142 | 49% (44–55) n=332 |
| Johnny Silverhand: Never Stop Fighting | attacked | 1300 | 67% (63–71) n=490 | 929 → 861 | 7% | 0 / 227 / 1073 | 87% (83–90) n=309 | 82% (73–89) n=95 | 50% (44–56) n=243 |
| Sketchy Ripper | attacked | 988 | 49% (45–54) n=513 | 1520 → 920 | 39% | 258 / 339 / 391 | 67% (61–72) n=314 | 37% (30–45) n=155 | 34% (28–41) n=203 |
| Meredith Stout: Stone Cold Corpo | played | 959 | 54% (50–57) n=688 | 1607 → 950 | 41% | 364 / 356 / 239 | 66% (61–71) n=338 | 47% (41–53) n=254 | 37% (31–44) n=213 |
| Sketchy Ripper | played | 954 | 49% (45–52) n=683 | 1464 → 913 | 38% | 545 / 191 / 218 | 62% (57–66) n=403 | 33% (28–39) n=264 | 25% (18–34) n=115 |
| Rockn' Rockerboy | played | 936 | 54% (50–58) n=681 | 1182 → 934 | 21% | 403 / 306 / 227 | 69% (64–73) n=381 | 43% (36–49) n=220 | 34% (27–41) n=193 |
| Detonate | sold | 857 | 52% (48–56) n=637 | 1406 → 857 | 39% | 426 / 252 / 179 | 66% (61–71) n=329 | 40% (34–46) n=235 | 36% (30–44) n=179 |
| Meredith Stout: Stone Cold Corpo | attacked | 854 | 59% (54–63) n=422 | 1297 → 815 | 37% | 103 / 349 / 402 | 77% (71–82) n=240 | 52% (45–60) n=164 | 41% (34–49) n=174 |
| Johnny Silverhand: Never Stop Fighting | played | 852 | 57% (53–60) n=663 | 1611 → 852 | 47% | 0 / 496 / 356 | 72% (67–77) n=345 | 56% (46–65) n=106 | 37% (32–42) n=299 |
| Secondhand Bombus | played | 845 | 47% (44–51) n=639 | 2385 → 809 | 66% | 153 / 418 / 274 | 57% (52–62) n=399 | 28% (22–36) n=145 | 30% (24–37) n=184 |
| Zetatech Faceplate | sold | 771 | 52% (48–56) n=585 | 2658 → 771 | 71% | 102 / 303 / 366 | 66% (61–72) n=268 | 51% (43–60) n=136 | 37% (31–42) n=271 |
| Adrenaline Converter | played | 755 | 51% (47–55) n=587 | 1597 → 712 | 55% | 223 / 343 / 189 | 64% (58–69) n=318 | 36% (29–43) n=174 | 39% (32–47) n=160 |
| Mandibular Upgrade | sold | 731 | 50% (46–54) n=585 | 860 → 731 | 15% | 373 / 163 / 195 | 61% (56–67) n=280 | 42% (35–48) n=211 | 31% (25–39) n=159 |
| Viktor Vektor: Sit Down and Relax | called | 706 | 51% (47–55) n=706 | 722 → 706 | 2% | 233 / 291 / 182 | 63% (59–68) n=430 | 34% (26–42) n=133 | 29% (23–37) n=143 |
| River Ward: Detective on the Hunt | called | 705 | 50% (47–54) n=705 | 747 → 705 | 6% | 240 / 292 / 173 | 62% (58–67) n=438 | 33% (26–41) n=133 | 29% (22–37) n=134 |

(32 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24276 | 10% | 0 / 1801 / 6043 / 11192 / 5116 / 124 |
| gig/steal | 4593 | 41% | 565 / 853 / 1879 / 1292 / 4 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3787 | 64% | 0 / 2009 / 1721 / 57 / 0 / 0 |
| unit/equip | 2899 | 72% | 494 / 667 / 1504 / 234 / 0 / 0 |
| card/search | 2269 | 72% | 0 / 993 / 1267 / 9 / 0 / 0 |
| mulligan | 968 | 20% | 0 / 968 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 755 | 22% | 0 / 0 / 4 / 85 / 453 / 213 |
| unit/defeat | 545 | 41% | 64 / 101 / 349 / 31 / 0 / 0 |
| card/trash | 529 | 54% | 0 / 529 / 0 / 0 / 0 / 0 |
| card/playFree | 501 | 89% | 277 / 141 / 83 / 0 / 0 / 0 |
| unit/call | 103 | 100% | 0 / 25 / 78 / 0 / 0 / 0 |
| card/discard | 85 | 55% | 22 / 18 / 44 / 1 / 0 / 0 |
| unit/protect | 82 | 74% | 37 / 34 / 11 / 0 / 0 / 0 |
| unit/sacrifice | 77 | 88% | 55 / 16 / 6 / 0 / 0 / 0 |
| card/defeat | 42 | 98% | 39 / 3 / 0 / 0 / 0 / 0 |
| yesno/call | 27 | 100% | 0 / 27 / 0 / 0 / 0 / 0 |
| yesno/draw | 8 | 100% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 5 | 0% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 2 | 50% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 3191 attacks. Reacted to 1070 (deck won 44% (41–48) n=690): stole 377, stoleNothing 4, attackerGone 31, targetGone 552, bothGone 105, noneGone 1. Let 2121 resolve (47% (44–51) n=763): stole 1703, stoleNothing 19, attackerGone 13, targetGone 292, bothGone 92, noneGone 2. Choices: endReact 2437, call 490, ability 171, block 602, play 87.

## Collectors Campus Friendly #4: V / Jackie / River (BBY) — 968 games, 48% won, 43459 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| V: Corporate Exile | attacked | 1653 | 45% (42–48) n=858 | 1819 → 1653 | 9% | 186 / 600 / 867 | 54% (50–58) n=583 | 51% (43–58) n=168 | 36% (31–41) n=346 |
| Rockn' Rockerboy | attacked | 1459 | 54% (50–58) n=556 | 1465 → 1322 | 10% | 0 / 594 / 865 | 66% (61–71) n=366 | 68% (60–75) n=155 | 42% (37–48) n=309 |
| Psycho Squad | attacked | 1337 | 53% (49–57) n=586 | 1481 → 1238 | 16% | 189 / 439 / 709 | 65% (60–70) n=311 | 55% (48–61) n=236 | 45% (40–51) n=308 |
| Augmented Negotiators | played | 1084 | 48% (44–51) n=733 | 2572 → 988 | 62% | 235 / 350 / 499 | 60% (55–65) n=379 | 44% (38–50) n=260 | 33% (28–39) n=251 |
| Psycho Squad | played | 1021 | 49% (46–53) n=731 | 2009 → 1003 | 50% | 386 / 281 / 354 | 57% (52–62) n=362 | 49% (43–55) n=298 | 37% (31–44) n=211 |
| Rockn' Rockerboy | played | 954 | 50% (46–53) n=686 | 1535 → 953 | 38% | 306 / 353 / 295 | 58% (53–63) n=412 | 49% (42–56) n=216 | 29% (23–36) n=200 |
| V: Corporate Exile | Go Solo (self-paid 879) | 879 | 45% (42–48) n=879 | 1108 → 879 | 21% | 186 / 403 / 290 | 51% (46–55) n=483 | 44% (36–53) n=117 | 35% (29–41) n=279 |
| Dying Night: V's Pistol | sold | 819 | 45% (41–49) n=626 | 1290 → 819 | 37% | 470 / 165 / 184 | 50% (44–55) n=333 | 45% (39–51) n=232 | 37% (30–45) n=146 |
| Zetatech Faceplate | sold | 808 | 47% (43–51) n=613 | 2033 → 808 | 60% | 217 / 315 / 276 | 52% (47–58) n=302 | 48% (41–56) n=186 | 37% (31–44) n=218 |
| Chrome Reverie | sold | 797 | 48% (44–52) n=613 | 1702 → 797 | 53% | 301 / 297 / 199 | 54% (49–59) n=363 | 50% (42–58) n=153 | 35% (29–42) n=199 |
| V: Corporate Exile | called | 773 | 47% (44–51) n=773 | 773 → 773 | 0% | 281 / 379 / 113 | 50% (46–55) n=495 | 36% (28–44) n=132 | 47% (39–55) n=146 |
| Jackie Welles: Pour One Out For Me | called | 772 | 48% (45–52) n=772 | 772 → 772 | 0% | 284 / 336 / 152 | 54% (50–58) n=547 | 40% (32–49) n=112 | 27% (19–35) n=113 |
| River Ward: Detective on the Hunt | called | 752 | 45% (42–49) n=752 | 752 → 752 | 0% | 274 / 332 / 146 | 52% (48–56) n=500 | 36% (29–45) n=140 | 27% (19–36) n=112 |
| Trust No One | sold | 665 | 44% (40–48) n=536 | 1439 → 665 | 54% | 225 / 218 / 222 | 53% (47–60) n=223 | 44% (37–51) n=196 | 30% (24–36) n=192 |
| Tetratronic Rippler | sold | 598 | 46% (42–51) n=509 | 754 → 598 | 21% | 326 / 84 / 188 | 51% (45–57) n=253 | 48% (41–56) n=176 | 29% (21–38) n=118 |

(30 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23756 | 7% | 0 / 2273 / 6108 / 9570 / 5662 / 143 |
| gig/steal | 4688 | 36% | 435 / 920 / 2007 / 1313 / 13 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2855 | 68% | 0 / 1802 / 1046 / 7 / 0 / 0 |
| gigValue/adjust | 2787 | 23% | 0 / 80 / 565 / 978 / 1039 / 125 |
| unit/bottomdeck | 1105 | 73% | 623 / 173 / 294 / 15 / 0 / 0 |
| card/search | 1031 | 54% | 0 / 219 / 812 / 0 / 0 / 0 |
| mulligan | 968 | 36% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/discard | 602 | 68% | 20 / 289 / 275 / 18 / 0 / 0 |
| unit/equip | 540 | 73% | 140 / 114 / 275 / 11 / 0 / 0 |
| yesno/trashTop | 213 | 48% | 0 / 213 / 0 / 0 / 0 / 0 |
| unit/weaken | 211 | 69% | 66 / 74 / 71 / 0 / 0 / 0 |
| card/playFree | 183 | 98% | 171 / 12 / 0 / 0 / 0 / 0 |
| unit/cantAttack | 175 | 63% | 56 / 68 / 51 / 0 / 0 / 0 |
| mode/mode | 142 | 95% | 0 / 7 / 135 / 0 / 0 / 0 |
| card/trash | 109 | 59% | 0 / 109 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 106 | 88% | 67 / 29 / 10 / 0 / 0 / 0 |
| unit/call | 75 | 100% | 0 / 31 / 44 / 0 / 0 / 0 |
| card/discardForNothing | 13 | 0% | 0 / 8 / 5 / 0 / 0 / 0 |
| yesno/draw | 10 | 100% | 0 / 10 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 9 | 22% | 0 / 9 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 9 | 0% | 0 / 9 / 0 / 0 / 0 / 0 |

Reaction windows: 2558 attacks. Reacted to 788 (deck won 42% (38–46) n=571): stole 305, attackerGone 11, targetGone 427, bothGone 45. Let 1770 resolve (44% (40–47) n=658): stole 1355, stoleNothing 3, attackerGone 1, targetGone 344, bothGone 67. Choices: block 408, call 381, endReact 1934, play 68, ability 64.

## Collectors Campus Friendly #6: V / Jackie / Padre (RGG) — 968 games, 62% won, 43537 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| MaxTac AV | attacked | 1312 | 66% (62–70) n=501 | 1352 → 1223 | 10% | 0 / 577 / 735 | 80% (75–84) n=337 | 77% (69–83) n=130 | 57% (51–63) n=268 |
| Pepe Najarro: Working Doubles | attacked | 1218 | 65% (61–69) n=525 | 1359 → 1133 | 17% | 142 / 472 / 604 | 80% (75–84) n=296 | 67% (60–73) n=218 | 54% (48–60) n=256 |
| Jackie Welles: Mama's Favorite | attacked | 1137 | 59% (55–63) n=624 | 1251 → 1137 | 9% | 0 / 382 / 755 | 75% (70–79) n=358 | 66% (57–74) n=109 | 46% (40–51) n=323 |
| Padre: Man of the Cross | ability | 968 | 51% (47–55) n=587 | 2816 → 968 | 66% | 9 / 134 / 825 | 73% (69–78) n=380 | 21% (15–29) n=130 | 18% (14–24) n=228 |
| Peace Offering | sold | 927 | 60% (56–64) n=679 | 1754 → 927 | 47% | 341 / 371 / 215 | 68% (63–73) n=348 | 57% (50–63) n=209 | 46% (40–52) n=236 |
| Sandevistan | sold | 900 | 61% (57–65) n=660 | 1245 → 900 | 28% | 477 / 228 / 195 | 72% (68–77) n=349 | 54% (48–60) n=242 | 45% (38–52) n=186 |
| V: Streetkid | attacked | 847 | 56% (52–60) n=503 | 985 → 847 | 14% | 93 / 234 / 520 | 72% (66–76) n=306 | 64% (54–73) n=100 | 36% (29–42) n=205 |
| Pepe Najarro: Working Doubles | played | 831 | 63% (59–67) n=629 | 1835 → 819 | 55% | 397 / 222 / 212 | 71% (65–75) n=307 | 60% (54–65) n=277 | 49% (41–57) n=148 |
| Memory Relapse | sold | 822 | 63% (59–66) n=621 | 2557 → 822 | 68% | 94 / 313 / 415 | 73% (68–78) n=311 | 62% (54–70) n=133 | 49% (42–55) n=247 |
| MaxTac Squadron | played | 811 | 61% (57–65) n=616 | 2011 → 758 | 62% | 270 / 244 / 297 | 76% (71–80) n=311 | 51% (44–57) n=245 | 43% (35–51) n=140 |
| MaxTac Squadron | attacked | 805 | 64% (59–68) n=429 | 976 → 731 | 25% | 80 / 266 / 459 | 79% (73–84) n=225 | 67% (60–74) n=162 | 49% (42–56) n=189 |
| MaxTac AV | played | 799 | 61% (57–65) n=622 | 1315 → 799 | 39% | 370 / 208 / 221 | 73% (68–77) n=347 | 61% (54–67) n=204 | 32% (25–39) n=160 |
| Meredith Stout: Stone Cold Corpo | played | 736 | 60% (56–64) n=579 | 2374 → 706 | 70% | 141 / 183 / 412 | 74% (69–79) n=273 | 58% (50–65) n=179 | 43% (36–50) n=198 |
| V: Streetkid | called | 725 | 59% (56–63) n=725 | 725 → 725 | 0% | 282 / 258 / 185 | 67% (63–72) n=460 | 47% (39–55) n=130 | 44% (36–53) n=135 |
| Jackie Welles: Mama's Favorite | called | 720 | 61% (57–64) n=720 | 720 → 720 | 0% | 263 / 279 / 178 | 69% (65–73) n=471 | 45% (37–54) n=119 | 44% (36–52) n=130 |

(34 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23842 | 6% | 0 / 2289 / 6106 / 8661 / 6602 / 184 |
| gig/steal | 4877 | 37% | 420 / 858 / 2252 / 1333 / 14 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2226 | 61% | 0 / 1422 / 797 / 7 / 0 / 0 |
| gigValue/setGig | 1109 | 7% | 2 / 1 / 10 / 81 / 283 / 732 |
| mulligan | 968 | 18% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/ready | 887 | 58% | 276 / 450 / 161 / 0 / 0 / 0 |
| mode/mode | 886 | 59% | 0 / 886 / 0 / 0 / 0 / 0 |
| unit/equip | 873 | 81% | 201 / 284 / 359 / 29 / 0 / 0 |
| gig/swapGive | 794 | 31% | 0 / 34 / 573 / 187 / 0 / 0 |
| unit/spend | 656 | 73% | 345 / 214 / 96 / 1 / 0 / 0 |
| gig/swapTake | 649 | 51% | 146 / 182 / 193 / 122 / 6 / 0 |
| unit/defeat | 647 | 55% | 208 / 202 / 231 / 6 / 0 / 0 |
| yesno/replaceDefeat | 518 | 12% | 0 / 518 / 0 / 0 / 0 / 0 |
| card/search | 497 | 84% | 325 / 85 / 52 / 35 / 0 / 0 |
| card/discard | 108 | 42% | 17 / 32 / 55 / 4 / 0 / 0 |
| unit/sacrifice | 106 | 80% | 66 / 29 / 11 / 0 / 0 / 0 |
| mode/rivalChoice | 9 | 0% | 0 / 9 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 25% | 0 / 8 / 0 / 0 / 0 / 0 |
| yesno/draw | 5 | 100% | 0 / 5 / 0 / 0 / 0 / 0 |

Reaction windows: 2021 attacks. Reacted to 768 (deck won 55% (51–59) n=579): fizzled 23, stole 303, attackerGone 22, targetGone 370, bothGone 47, noneGone 3. Let 1253 resolve (62% (58–66) n=552): stole 858, stoleNothing 9, attackerGone 4, targetGone 305, bothGone 71, noneGone 6. Choices: endReact 1361, call 508, block 333, ability 24.

## Discord 5k #1: Smasher / River / Reyes (RYY) — 968 games, 45% won, 44863 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Johnny Silverhand: Never Stop Fighting | attacked | 1303 | 57% (52–61) n=485 | 971 → 886 | 9% | 0 / 274 / 1029 | 77% (72–81) n=288 | 74% (66–81) n=120 | 41% (35–47) n=246 |
| Meredith Stout: Stone Cold Corpo | played | 1011 | 44% (40–48) n=716 | 1925 → 990 | 49% | 307 / 377 / 327 | 59% (54–65) n=323 | 36% (30–41) n=280 | 31% (25–37) n=236 |
| Muamar Reyes: El Capitán | ability | 972 | 38% (35–42) n=627 | 2865 → 972 | 66% | 45 / 173 / 754 | 60% (55–65) n=351 | 25% (18–33) n=134 | 9% (6–12) n=280 |
| Secondhand Bombus | played | 898 | 43% (39–46) n=668 | 2739 → 859 | 69% | 109 / 396 / 393 | 56% (51–61) n=394 | 28% (22–36) n=141 | 21% (16–27) n=226 |
| Safety Override | sold | 876 | 45% (41–49) n=645 | 1517 → 876 | 42% | 357 / 310 / 209 | 56% (50–61) n=320 | 42% (36–49) n=225 | 29% (24–36) n=208 |
| Johnny Silverhand: Never Stop Fighting | played | 856 | 47% (43–51) n=651 | 1463 → 856 | 41% | 0 / 521 / 335 | 62% (56–67) n=325 | 46% (38–55) n=119 | 30% (25–35) n=289 |
| Zetatech Faceplate | sold | 796 | 45% (41–49) n=607 | 1922 → 796 | 59% | 171 / 360 / 265 | 55% (49–61) n=286 | 41% (34–49) n=172 | 33% (28–40) n=231 |
| Meredith Stout: Stone Cold Corpo | attacked | 775 | 45% (41–50) n=419 | 1227 → 741 | 40% | 82 / 276 / 417 | 64% (57–70) n=237 | 40% (32–48) n=151 | 24% (18–31) n=157 |
| Adam Smasher: Ender of Legends | called | 752 | 43% (40–47) n=752 | 752 → 752 | 0% | 306 / 246 / 200 | 54% (49–58) n=474 | 28% (22–36) n=149 | 24% (17–32) n=129 |
| Dexter DeShawn: One Last Chance | attacked | 750 | 49% (44–54) n=394 | 1076 → 724 | 33% | 98 / 307 / 345 | 62% (55–68) n=206 | 51% (43–59) n=146 | 37% (30–44) n=189 |
| River Ward: Detective on the Hunt | called | 735 | 44% (40–48) n=735 | 735 → 735 | 0% | 304 / 277 / 154 | 55% (50–59) n=457 | 28% (22–35) n=168 | 24% (17–32) n=110 |
| River Ward: Detective on the Hunt | ability | 725 | 39% (35–44) n=525 | 2855 → 725 | 75% | 42 / 189 / 494 | 57% (52–63) n=275 | 25% (17–33) n=110 | 16% (12–22) n=223 |
| Muamar Reyes: El Capitán | called | 706 | 44% (40–48) n=706 | 706 → 706 | 0% | 293 / 253 / 160 | 55% (50–59) n=428 | 34% (27–42) n=143 | 20% (14–28) n=135 |
| Dexter DeShawn: One Last Chance | played | 680 | 45% (41–50) n=564 | 927 → 668 | 28% | 317 / 207 / 156 | 53% (47–59) n=280 | 42% (35–49) n=210 | 27% (20–35) n=126 |
| Mantis Blades | sold | 674 | 45% (40–49) n=545 | 1137 → 674 | 41% | 403 / 112 / 159 | 55% (49–61) n=290 | 39% (33–46) n=194 | 24% (17–32) n=119 |

(35 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24153 | 10% | 0 / 1838 / 6225 / 10882 / 5102 / 106 |
| gig/steal | 3961 | 35% | 338 / 705 / 1721 / 1176 / 21 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3685 | 65% | 0 / 2005 / 1643 / 37 / 0 / 0 |
| gigValue/adjust | 2758 | 27% | 0 / 0 / 203 / 477 / 1599 / 479 |
| unit/equip | 1589 | 77% | 314 / 378 / 798 / 99 / 0 / 0 |
| mulligan | 968 | 15% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/muamarCall | 883 | 69% | 0 / 883 / 0 / 0 / 0 / 0 |
| unit/defeat | 666 | 59% | 223 / 138 / 283 / 22 / 0 / 0 |
| unit/protect | 644 | 47% | 180 / 233 / 228 / 3 / 0 / 0 |
| card/search | 495 | 78% | 0 / 273 / 198 / 21 / 3 / 0 |
| card/trash | 380 | 50% | 0 / 380 / 0 / 0 / 0 / 0 |
| card/playFree | 375 | 97% | 304 / 61 / 10 / 0 / 0 / 0 |
| unit/sacrifice | 359 | 59% | 137 / 131 / 91 / 0 / 0 / 0 |
| card/discard | 65 | 63% | 24 / 16 / 25 / 0 / 0 / 0 |
| yesno/draw | 5 | 100% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 4 | 50% | 0 / 4 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 3122 attacks. Reacted to 1032 (deck won 39% (35–43) n=670): stole 296, stoleNothing 1, attackerGone 39, targetGone 533, bothGone 94, noneGone 69. Let 2090 resolve (41% (38–45) n=731): stole 1578, stoleNothing 18, attackerGone 9, targetGone 410, bothGone 72, noneGone 3. Choices: block 683, endReact 2404, call 463, play 60, ability 75.

## Discord 5k #2: Jackie / Alt / Hanako (BBG) — 968 games, 52% won, 49125 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1593 | 54% (50–58) n=677 | 1600 → 1410 | 12% | 165 / 632 / 796 | 70% (65–74) n=405 | 58% (52–64) n=265 | 39% (33–44) n=306 |
| Alt Cunningham: Soulkiller Architect | ability | 1546 | 48% (45–52) n=830 | 3087 → 1511 | 51% | 10 / 343 / 1193 | 63% (59–67) n=568 | 40% (33–47) n=176 | 13% (10–16) n=388 |
| Jacked-In Voodoo Boy | attacked | 1338 | 57% (53–60) n=624 | 1323 → 1127 | 15% | 140 / 419 / 779 | 70% (66–74) n=446 | 57% (49–64) n=171 | 27% (21–33) n=219 |
| Jacked-In Voodoo Boy | played | 1332 | 53% (49–56) n=823 | 1794 → 1231 | 31% | 516 / 387 / 429 | 63% (59–67) n=544 | 43% (37–49) n=278 | 27% (21–34) n=168 |
| Pepe Najarro: Working Doubles | played | 1302 | 51% (47–54) n=806 | 1772 → 1271 | 28% | 428 / 434 / 440 | 62% (57–66) n=478 | 46% (41–52) n=339 | 22% (17–28) n=207 |
| Maman Brigitte: Spirit of Death | played | 1181 | 53% (50–57) n=775 | 1672 → 1178 | 30% | 370 / 317 / 494 | 65% (60–69) n=465 | 51% (44–57) n=251 | 28% (22–34) n=234 |
| Hanako Arasaka: Daughter of the Emperor | ability | 1082 | 42% (38–45) n=644 | 3002 → 1082 | 64% | 28 / 285 / 769 | 57% (52–62) n=401 | 31% (24–38) n=156 | 11% (8–15) n=306 |
| Maman Brigitte: Spirit of Death | attacked | 1078 | 58% (54–62) n=577 | 1260 → 976 | 23% | 0 / 454 / 624 | 74% (70–79) n=362 | 65% (57–72) n=155 | 33% (27–39) n=208 |
| Floor It | sold | 829 | 50% (47–54) n=626 | 1563 → 829 | 47% | 332 / 217 / 280 | 64% (58–69) n=318 | 45% (39–52) n=227 | 26% (20–33) n=171 |
| Trust No One | sold | 748 | 49% (45–53) n=581 | 1479 → 748 | 49% | 292 / 208 / 248 | 62% (56–67) n=299 | 50% (43–56) n=202 | 21% (15–28) n=160 |
| Riot Shield | sold | 743 | 51% (47–55) n=587 | 839 → 743 | 11% | 379 / 135 / 229 | 59% (53–64) n=306 | 50% (44–57) n=246 | 24% (17–33) n=109 |
| Hanako Arasaka: Daughter of the Emperor | called | 741 | 53% (49–56) n=741 | 741 → 741 | 0% | 248 / 370 / 123 | 61% (57–65) n=522 | 36% (29–45) n=143 | 29% (20–40) n=76 |
| Les Élémens | played | 738 | 57% (52–61) n=566 | 1657 → 736 | 56% | 170 / 294 / 274 | 69% (64–74) n=323 | 57% (50–64) n=173 | 32% (26–40) n=154 |
| Alt Cunningham: Soulkiller Architect | called | 733 | 53% (50–57) n=733 | 733 → 733 | 0% | 239 / 377 / 117 | 63% (58–67) n=510 | 39% (31–47) n=145 | 21% (13–31) n=78 |
| Jackie Welles: Pour One Out For Me | called | 719 | 55% (51–58) n=719 | 719 → 719 | 0% | 246 / 361 / 112 | 62% (58–66) n=497 | 48% (40–56) n=157 | 15% (9–26) n=65 |

(29 more card uses in the JSON report.)

Legal but never taken: Take Control (played, legal in 1467 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24324 | 7% | 0 / 1786 / 6085 / 10516 / 5753 / 184 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3728 | 40% | 391 / 878 / 1683 / 760 / 16 / 0 |
| card/search | 2020 | 57% | 0 / 460 / 1560 / 0 / 0 / 0 |
| unit/bottomdeck | 2016 | 85% | 1574 / 291 / 146 / 5 / 0 / 0 |
| card/discard | 1745 | 42% | 256 / 533 / 865 / 90 / 1 / 0 |
| gigValue/adjust | 1641 | 22% | 0 / 55 / 373 / 614 / 473 / 126 |
| react | 1537 | 44% | 0 / 832 / 699 / 6 / 0 / 0 |
| card/playFromTrash | 1231 | 52% | 342 / 337 / 473 / 78 / 1 / 0 |
| gig/swapGive | 1082 | 37% | 41 / 86 / 528 / 426 / 1 / 0 |
| gig/swapTake | 1082 | 33% | 77 / 125 / 482 / 390 / 8 / 0 |
| mulligan | 968 | 32% | 0 / 968 / 0 / 0 / 0 / 0 |
| yesno/discardFor | 871 | 98% | 0 / 871 / 0 / 0 / 0 / 0 |
| unit/ready | 575 | 100% | 0 / 392 / 183 / 0 / 0 / 0 |
| unit/weaken | 518 | 73% | 203 / 169 / 144 / 2 / 0 / 0 |
| gigValue/setGig | 451 | 12% | 0 / 3 / 23 / 37 / 68 / 320 |
| mode/mode | 449 | 96% | 0 / 25 / 424 / 0 / 0 / 0 |
| unit/adrenaline | 292 | 65% | 137 / 89 / 66 / 0 / 0 / 0 |
| unit/cantAttack | 265 | 69% | 112 / 87 / 65 / 1 / 0 / 0 |
| unit/stealMod | 208 | 70% | 49 / 74 / 84 / 1 / 0 / 0 |
| unit/sacrifice | 100 | 91% | 76 / 18 / 6 / 0 / 0 / 0 |
| unit/call | 78 | 100% | 0 / 35 / 43 / 0 / 0 / 0 |
| unit/equip | 48 | 71% | 0 / 2 / 33 / 13 / 0 / 0 |
| mode/foolOnTheHill | 11 | 36% | 0 / 11 / 0 / 0 / 0 / 0 |
| yesno/draw | 11 | 100% | 0 / 11 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 1381 attacks. Reacted to 752 (deck won 41% (37–45) n=590): stole 434, stoleNothing 158, attackerGone 4, targetGone 137, bothGone 19. Let 629 resolve (35% (30–41) n=331): stole 467, stoleNothing 1, targetGone 156, bothGone 5. Choices: endReact 678, play 335, call 516, block 8.

## Discord 5k #3: Smasher / River / Viktor (RYY) — 968 games, 51% won, 44788 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Johnny Silverhand: Never Stop Fighting | attacked | 1237 | 65% (60–69) n=472 | 887 → 834 | 6% | 0 / 236 / 1001 | 85% (80–89) n=255 | 70% (61–78) n=108 | 53% (47–59) n=255 |
| Meredith Stout: Stone Cold Corpo | played | 977 | 51% (48–55) n=693 | 1882 → 952 | 49% | 338 / 315 / 324 | 64% (59–69) n=349 | 43% (37–49) n=257 | 38% (32–45) n=226 |
| Zetatech Faceplate | sold | 877 | 52% (48–56) n=640 | 2550 → 877 | 66% | 137 / 388 / 352 | 69% (63–74) n=296 | 39% (32–46) n=179 | 42% (36–48) n=282 |
| Johnny Silverhand: Never Stop Fighting | played | 817 | 54% (50–58) n=648 | 1634 → 817 | 50% | 0 / 457 / 360 | 71% (66–76) n=319 | 41% (31–51) n=88 | 38% (33–44) n=310 |
| Meredith Stout: Stone Cold Corpo | attacked | 812 | 52% (47–57) n=423 | 1255 → 781 | 38% | 77 / 279 / 456 | 70% (64–75) n=261 | 47% (39–55) n=136 | 36% (29–43) n=182 |
| Mandibular Upgrade | sold | 775 | 51% (47–55) n=620 | 868 → 775 | 11% | 403 / 174 / 198 | 64% (58–69) n=318 | 39% (33–46) n=223 | 36% (28–44) n=137 |
| Mantis Blades | sold | 759 | 50% (46–54) n=593 | 1317 → 759 | 42% | 372 / 178 / 209 | 63% (58–69) n=306 | 39% (32–46) n=183 | 38% (31–46) n=173 |
| MaxTac Suppression Team | attacked | 753 | 58% (53–63) n=357 | 853 → 722 | 15% | 0 / 316 / 437 | 76% (69–81) n=197 | 60% (49–69) n=87 | 45% (38–52) n=182 |
| Adam Smasher: Ender of Legends | attacked | 736 | 53% (49–57) n=571 | 786 → 736 | 6% | 0 / 0 / 736 | 84% (79–88) n=255 | 74% (64–82) n=89 | 23% (19–28) n=305 |
| River Ward: Detective on the Hunt | called | 736 | 49% (46–53) n=736 | 767 → 736 | 4% | 313 / 262 / 161 | 60% (55–64) n=438 | 36% (29–43) n=171 | 32% (25–41) n=127 |
| Adam Smasher: Ender of Legends | called | 734 | 50% (46–54) n=734 | 734 → 734 | 0% | 267 / 223 / 244 | 63% (58–67) n=458 | 29% (22–36) n=147 | 29% (22–37) n=129 |
| Viktor Vektor: Sit Down and Relax | called | 722 | 52% (48–56) n=722 | 729 → 722 | 1% | 282 / 261 / 179 | 67% (62–71) n=430 | 34% (27–42) n=154 | 27% (20–35) n=138 |
| Arasaka Emergency Radioport | sold | 698 | 51% (47–55) n=578 | 1334 → 698 | 48% | 236 / 215 / 247 | 64% (58–70) n=259 | 49% (41–56) n=172 | 37% (31–44) n=215 |
| Sketchy Ripper | played | 657 | 49% (45–53) n=562 | 1156 → 646 | 44% | 395 / 101 / 161 | 65% (59–70) n=303 | 36% (30–42) n=213 | 21% (14–31) n=86 |
| River Ward: Detective on the Hunt | ability | 649 | 49% (45–54) n=467 | 2828 → 649 | 77% | 38 / 191 / 420 | 72% (66–77) n=254 | 32% (23–42) n=92 | 26% (20–32) n=210 |

(40 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24043 | 9% | 0 / 1851 / 6461 / 10616 / 4988 / 127 |
| gig/steal | 4429 | 36% | 373 / 709 / 1879 / 1454 / 14 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3085 | 64% | 0 / 1755 / 1304 / 26 / 0 / 0 |
| unit/equip | 2437 | 76% | 432 / 529 / 1289 / 187 / 0 / 0 |
| card/search | 1970 | 72% | 0 / 847 / 1108 / 15 / 0 / 0 |
| gigValue/adjust | 1367 | 30% | 0 / 0 / 107 / 263 / 751 / 246 |
| mulligan | 968 | 25% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 704 | 47% | 160 / 147 / 362 / 35 / 0 / 0 |
| card/playFree | 543 | 91% | 318 / 162 / 63 / 0 / 0 / 0 |
| card/trash | 484 | 52% | 0 / 484 / 0 / 0 / 0 / 0 |
| card/defeatGear | 312 | 20% | 0 / 148 / 155 / 9 / 0 / 0 |
| unit/sacrifice | 301 | 67% | 136 / 97 / 68 / 0 / 0 / 0 |
| yesno/draw | 70 | 100% | 0 / 70 / 0 / 0 / 0 / 0 |
| unit/call | 66 | 100% | 0 / 18 / 48 / 0 / 0 / 0 |
| card/discard | 65 | 55% | 20 / 17 / 26 / 2 / 0 / 0 |
| unit/protect | 46 | 70% | 24 / 15 / 7 / 0 / 0 / 0 |
| yesno/call | 16 | 100% | 0 / 16 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 43% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 2624 attacks. Reacted to 902 (deck won 46% (42–50) n=619): stole 345, stoleNothing 2, attackerGone 41, targetGone 445, bothGone 68, noneGone 1. Let 1722 resolve (47% (43–51) n=678): stole 1332, stoleNothing 22, attackerGone 5, targetGone 308, bothGone 55. Choices: call 439, endReact 1987, block 467, ability 147, play 45.

## Discord 5k #4: Jackie / Alt / Hanako (BBG) — 968 games, 50% won, 48749 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1605 | 54% (50–58) n=665 | 1677 → 1442 | 14% | 168 / 663 / 774 | 67% (63–72) n=428 | 51% (45–57) n=258 | 42% (37–48) n=307 |
| Alt Cunningham: Soulkiller Architect | ability | 1537 | 45% (42–49) n=810 | 3025 → 1489 | 51% | 5 / 329 / 1203 | 62% (58–66) n=545 | 31% (24–38) n=157 | 15% (12–19) n=389 |
| Jacked-In Voodoo Boy | played | 1326 | 50% (47–53) n=815 | 1764 → 1219 | 31% | 538 / 369 / 419 | 62% (57–66) n=530 | 36% (31–42) n=272 | 24% (18–31) n=158 |
| Jacked-In Voodoo Boy | attacked | 1303 | 54% (50–57) n=620 | 1300 → 1103 | 15% | 124 / 394 / 785 | 69% (65–74) n=422 | 46% (39–54) n=166 | 27% (21–33) n=225 |
| Pepe Najarro: Working Doubles | played | 1276 | 51% (48–54) n=808 | 1730 → 1251 | 28% | 456 / 437 / 383 | 62% (58–67) n=489 | 43% (38–48) n=337 | 27% (21–34) n=183 |
| Maman Brigitte: Spirit of Death | played | 1193 | 52% (49–56) n=790 | 1715 → 1188 | 31% | 374 / 361 / 458 | 65% (60–69) n=458 | 46% (40–52) n=263 | 30% (25–36) n=240 |
| Maman Brigitte: Spirit of Death | attacked | 1098 | 56% (52–60) n=592 | 1302 → 1030 | 21% | 0 / 480 / 618 | 71% (66–75) n=386 | 65% (57–72) n=142 | 36% (30–43) n=221 |
| Hanako Arasaka: Daughter of the Emperor | ability | 1089 | 38% (35–42) n=629 | 2978 → 1089 | 63% | 24 / 268 / 797 | 56% (51–61) n=377 | 28% (21–36) n=131 | 8% (5–12) n=300 |
| Peace Offering | sold | 754 | 47% (43–51) n=588 | 1534 → 754 | 51% | 351 / 191 / 212 | 60% (55–65) n=325 | 35% (29–42) n=206 | 29% (22–37) n=140 |
| Alt Cunningham: Soulkiller Architect | called | 748 | 51% (48–55) n=748 | 748 → 748 | 0% | 222 / 420 / 106 | 60% (56–64) n=539 | 38% (30–46) n=132 | 14% (8–24) n=77 |
| Riot Shield | sold | 748 | 50% (46–54) n=602 | 849 → 748 | 12% | 368 / 128 / 252 | 64% (58–69) n=318 | 47% (41–53) n=234 | 21% (15–29) n=133 |
| Hanako Arasaka: Daughter of the Emperor | called | 747 | 52% (49–56) n=747 | 747 → 747 | 0% | 232 / 389 / 126 | 59% (55–63) n=536 | 45% (37–54) n=135 | 21% (13–31) n=76 |
| Jackie Welles: Pour One Out For Me | called | 743 | 53% (49–56) n=743 | 743 → 743 | 0% | 230 / 383 / 130 | 63% (59–67) n=505 | 36% (29–43) n=157 | 22% (15–32) n=81 |
| Trust No One | sold | 692 | 48% (44–52) n=556 | 1417 → 692 | 51% | 280 / 195 / 217 | 61% (55–67) n=268 | 43% (37–50) n=218 | 21% (15–29) n=140 |
| Les Élémens | played | 685 | 54% (50–58) n=560 | 1539 → 683 | 56% | 148 / 290 / 247 | 69% (64–74) n=319 | 45% (38–53) n=162 | 27% (20–35) n=144 |

(31 more card uses in the JSON report.)

Legal but never taken: Take Control (played, legal in 1467 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24250 | 8% | 0 / 1844 / 6193 / 10540 / 5506 / 167 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3763 | 40% | 371 / 902 / 1759 / 718 / 13 / 0 |
| unit/bottomdeck | 1949 | 87% | 1544 / 278 / 127 / 0 / 0 / 0 |
| card/search | 1728 | 58% | 0 / 387 / 1341 / 0 / 0 / 0 |
| card/discard | 1722 | 44% | 241 / 535 / 881 / 63 / 2 / 0 |
| gigValue/adjust | 1706 | 22% | 0 / 58 / 354 / 628 / 564 / 102 |
| react | 1537 | 48% | 0 / 908 / 626 / 3 / 0 / 0 |
| card/playFromTrash | 1210 | 51% | 349 / 349 / 438 / 74 / 0 / 0 |
| gig/swapGive | 1089 | 36% | 29 / 80 / 548 / 430 / 2 / 0 |
| gig/swapTake | 1089 | 31% | 69 / 112 / 526 / 374 / 8 / 0 |
| mulligan | 968 | 30% | 0 / 968 / 0 / 0 / 0 / 0 |
| yesno/discardFor | 847 | 98% | 0 / 847 / 0 / 0 / 0 / 0 |
| unit/ready | 599 | 100% | 0 / 397 / 202 / 0 / 0 / 0 |
| mode/mode | 474 | 92% | 0 / 39 / 435 / 0 / 0 / 0 |
| unit/weaken | 442 | 73% | 163 / 137 / 137 / 5 / 0 / 0 |
| gigValue/setGig | 387 | 15% | 0 / 4 / 28 / 47 / 47 / 261 |
| unit/adrenaline | 336 | 65% | 163 / 103 / 70 / 0 / 0 / 0 |
| unit/cantAttack | 243 | 65% | 90 / 97 / 55 / 1 / 0 / 0 |
| unit/stealMod | 206 | 68% | 34 / 89 / 82 / 1 / 0 / 0 |
| unit/equip | 162 | 83% | 31 / 16 / 82 / 33 / 0 / 0 |
| unit/sacrifice | 100 | 90% | 79 / 16 / 5 / 0 / 0 / 0 |
| unit/call | 52 | 100% | 0 / 17 / 35 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 63% | 0 / 8 / 0 / 0 / 0 / 0 |
| yesno/draw | 8 | 100% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 1439 attacks. Reacted to 729 (deck won 38% (34–42) n=573): stole 413, stoleNothing 151, attackerGone 5, targetGone 145, bothGone 15. Let 710 resolve (35% (31–41) n=350): stole 513, stoleNothing 5, targetGone 182, bothGone 10. Choices: endReact 743, call 508, play 277, block 9.

## Discord 5k #5: V / Smasher / Padre (RRG) — 968 games, 57% won, 44761 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1267 | 60% (56–64) n=555 | 1480 → 1159 | 22% | 119 / 498 / 650 | 76% (70–80) n=279 | 64% (57–70) n=204 | 58% (52–63) n=345 |
| 6th Street Recruits | attacked | 1192 | 59% (55–63) n=555 | 1400 → 1094 | 22% | 94 / 469 / 629 | 79% (74–84) n=244 | 63% (56–70) n=163 | 53% (47–58) n=375 |
| Synapse Burnout | sold | 902 | 58% (54–61) n=666 | 1290 → 902 | 30% | 474 / 231 / 197 | 65% (60–70) n=333 | 53% (47–59) n=238 | 48% (41–55) n=197 |
| V: Streetkid | attacked | 851 | 48% (44–52) n=534 | 1027 → 851 | 17% | 113 / 249 / 489 | 61% (56–66) n=312 | 57% (46–67) n=86 | 34% (29–40) n=249 |
| Peace Offering | sold | 851 | 54% (50–58) n=642 | 1690 → 851 | 50% | 352 / 307 / 192 | 62% (57–68) n=287 | 48% (41–55) n=192 | 49% (43–55) n=271 |
| Animals Wrecker | attacked | 845 | 68% (63–72) n=397 | 837 → 804 | 4% | 0 / 245 / 600 | 88% (82–92) n=163 | 75% (66–82) n=100 | 63% (57–69) n=283 |
| Pepe Najarro: Working Doubles | played | 828 | 57% (53–61) n=630 | 1670 → 819 | 51% | 421 / 210 / 197 | 68% (62–73) n=285 | 52% (46–58) n=259 | 48% (41–55) n=189 |
| 6th Street Recruits | played | 809 | 57% (53–61) n=619 | 1628 → 803 | 51% | 408 / 168 / 233 | 65% (60–70) n=299 | 56% (49–62) n=244 | 44% (37–51) n=173 |
| Memory Relapse | sold | 803 | 56% (52–60) n=626 | 2576 → 803 | 69% | 105 / 338 / 360 | 65% (59–70) n=268 | 63% (54–70) n=128 | 45% (40–51) n=324 |
| Padre: Man of the Cross | ability | 789 | 44% (40–48) n=548 | 3130 → 789 | 75% | 14 / 153 / 622 | 67% (62–73) n=295 | 35% (26–44) n=101 | 16% (12–21) n=263 |
| Industrial Assembly | sold | 743 | 54% (50–58) n=569 | 1573 → 743 | 53% | 245 / 296 / 202 | 62% (56–68) n=225 | 49% (42–56) n=192 | 45% (39–51) n=245 |
| Adam Smasher: Ender of Legends | called | 715 | 57% (53–61) n=715 | 715 → 715 | 0% | 350 / 196 / 169 | 66% (62–70) n=465 | 47% (39–56) n=133 | 32% (24–41) n=117 |
| V: Streetkid | called | 706 | 57% (53–60) n=706 | 706 → 706 | 0% | 327 / 217 / 162 | 63% (58–67) n=467 | 49% (40–58) n=115 | 42% (34–51) n=124 |
| Meredith Stout: Stone Cold Corpo | played | 697 | 54% (49–58) n=539 | 2407 → 681 | 72% | 186 / 220 / 291 | 62% (55–68) n=191 | 53% (46–60) n=186 | 45% (39–51) n=231 |
| Bonnie and Clyde | sold | 679 | 56% (52–60) n=539 | 2772 → 679 | 76% | 64 / 235 / 380 | 72% (65–78) n=210 | 63% (54–72) n=115 | 45% (39–51) n=279 |

(30 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1792 turns), Adam Smasher: Ender of Legends (Legend play, legal in 458 turns), Synapse Burnout (played, legal in 1340 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24721 | 9% | 0 / 1934 / 6548 / 8806 / 7206 / 227 |
| gig/steal | 5366 | 30% | 277 / 730 / 2387 / 1945 / 27 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2374 | 59% | 0 / 1544 / 825 / 5 / 0 / 0 |
| unit/defeat | 1084 | 66% | 374 / 312 / 373 / 25 / 0 / 0 |
| mulligan | 968 | 13% | 0 / 968 / 0 / 0 / 0 / 0 |
| gigValue/setGig | 966 | 11% | 0 / 4 / 8 / 95 / 290 / 569 |
| card/search | 963 | 63% | 313 / 335 / 249 / 62 / 4 / 0 |
| mode/mode | 898 | 56% | 0 / 898 / 0 / 0 / 0 / 0 |
| unit/spend | 718 | 79% | 430 / 202 / 85 / 1 / 0 / 0 |
| card/playFree | 620 | 63% | 0 / 104 / 445 / 71 / 0 / 0 |
| gigValue/adjust | 602 | 7% | 0 / 24 / 141 / 13 / 89 / 335 |
| unit/equip | 548 | 87% | 73 / 165 / 272 / 38 / 0 / 0 |
| unit/ready | 395 | 93% | 0 / 306 / 89 / 0 / 0 / 0 |
| unit/adrenaline | 393 | 68% | 194 / 124 / 75 / 0 / 0 / 0 |
| unit/sacrifice | 112 | 88% | 81 / 14 / 17 / 0 / 0 / 0 |
| card/discard | 74 | 53% | 20 / 17 / 32 / 5 / 0 / 0 |
| unit/pump | 66 | 77% | 20 / 25 / 21 / 0 / 0 / 0 |
| yesno/draw | 14 | 100% | 0 / 14 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 4 | 25% | 0 / 4 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 2183 attacks. Reacted to 899 (deck won 50% (46–54) n=635): stole 463, attackerGone 63, targetGone 322, bothGone 50, noneGone 1. Let 1284 resolve (54% (50–58) n=538): stole 820, stoleNothing 12, attackerGone 12, targetGone 388, bothGone 52. Choices: call 628, endReact 1407, block 273, play 66.

## Discord 5k #6: Jackie / Alt / Hanako (BBG) — 968 games, 48% won, 48252 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1492 | 51% (47–55) n=651 | 1548 → 1320 | 15% | 162 / 656 / 674 | 68% (63–73) n=396 | 49% (43–56) n=225 | 36% (31–42) n=306 |
| Jacked-In Voodoo Boy | attacked | 1325 | 50% (46–53) n=600 | 1280 → 1095 | 14% | 141 / 447 / 737 | 64% (59–69) n=398 | 51% (44–59) n=170 | 26% (21–32) n=248 |
| Jacked-In Voodoo Boy | played | 1265 | 49% (45–52) n=797 | 1741 → 1182 | 32% | 557 / 329 / 379 | 59% (55–63) n=529 | 37% (31–43) n=257 | 19% (14–26) n=176 |
| Pepe Najarro: Working Doubles | played | 1236 | 48% (45–52) n=789 | 1801 → 1223 | 32% | 469 / 401 / 366 | 59% (55–63) n=469 | 41% (36–47) n=324 | 25% (19–31) n=199 |
| Alt Cunningham: Soulkiller Architect | ability | 1193 | 42% (39–46) n=707 | 3058 → 1158 | 62% | 9 / 262 / 922 | 63% (58–67) n=419 | 31% (24–39) n=145 | 14% (11–18) n=362 |
| Hanako Arasaka: Daughter of the Emperor | ability | 932 | 35% (31–39) n=567 | 2992 → 932 | 69% | 19 / 223 / 690 | 52% (47–58) n=319 | 21% (15–29) n=119 | 9% (6–13) n=296 |
| Valentino Street Racer | played | 822 | 48% (44–52) n=664 | 1382 → 795 | 42% | 223 / 312 / 287 | 61% (56–66) n=373 | 40% (34–47) n=205 | 23% (17–30) n=152 |
| Peace Offering | sold | 809 | 49% (45–53) n=610 | 1398 → 809 | 42% | 412 / 178 / 219 | 60% (54–65) n=319 | 42% (36–49) n=237 | 29% (23–38) n=139 |
| Trust No One | sold | 795 | 46% (42–50) n=592 | 1332 → 795 | 40% | 336 / 198 / 261 | 60% (54–65) n=284 | 46% (39–52) n=217 | 23% (18–30) n=180 |
| Nocturne OP55 N1 | sold | 763 | 46% (42–50) n=598 | 1928 → 763 | 60% | 272 / 296 / 195 | 59% (53–64) n=340 | 40% (33–48) n=161 | 19% (14–26) n=177 |
| Jackie Welles: Pour One Out For Me | called | 756 | 50% (47–54) n=756 | 756 → 756 | 0% | 275 / 356 / 125 | 60% (56–64) n=524 | 31% (24–39) n=152 | 24% (16–34) n=80 |
| Alt Cunningham: Soulkiller Architect | called | 739 | 49% (46–53) n=739 | 739 → 739 | 0% | 268 / 372 / 99 | 59% (55–63) n=504 | 31% (24–39) n=151 | 23% (15–33) n=84 |
| Hanako Arasaka: Daughter of the Emperor | called | 737 | 48% (45–52) n=737 | 737 → 737 | 0% | 257 / 357 / 123 | 56% (52–60) n=515 | 39% (32–48) n=137 | 16% (10–26) n=85 |
| Maman Brigitte: Spirit of Death | played | 694 | 52% (48–56) n=581 | 1209 → 692 | 43% | 225 / 198 / 271 | 62% (57–68) n=305 | 48% (40–55) n=170 | 36% (29–44) n=156 |
| Valentino Street Racer | attacked | 693 | 49% (44–53) n=461 | 937 → 671 | 28% | 44 / 267 / 382 | 68% (62–73) n=254 | 56% (47–64) n=117 | 28% (22–35) n=184 |

(36 more card uses in the JSON report.)

Legal but never taken: Valentino Street Racer (reaction, legal in 6 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24632 | 7% | 0 / 1907 / 6246 / 10509 / 5801 / 169 |
| gig/steal | 4016 | 40% | 403 / 901 / 1776 / 910 / 26 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 1950 | 52% | 0 / 1294 / 650 / 6 / 0 / 0 |
| gigValue/adjust | 1921 | 24% | 0 / 69 / 498 / 705 / 536 / 113 |
| card/search | 1691 | 57% | 0 / 377 / 1314 / 0 / 0 / 0 |
| unit/bottomdeck | 1522 | 86% | 1186 / 221 / 112 / 3 / 0 / 0 |
| card/discard | 1055 | 49% | 206 / 380 / 444 / 25 / 0 / 0 |
| mulligan | 968 | 18% | 0 / 968 / 0 / 0 / 0 / 0 |
| gig/swapGive | 932 | 35% | 33 / 70 / 493 / 335 / 1 / 0 |
| gig/swapTake | 932 | 29% | 42 / 95 / 419 / 364 / 12 / 0 |
| card/playFromTrash | 822 | 61% | 322 / 260 / 229 / 11 / 0 / 0 |
| unit/ready | 621 | 100% | 0 / 418 / 203 / 0 / 0 / 0 |
| unit/adrenaline | 605 | 60% | 275 / 188 / 140 / 2 / 0 / 0 |
| yesno/discardFor | 518 | 99% | 0 / 518 / 0 / 0 / 0 / 0 |
| mode/mode | 374 | 93% | 0 / 26 / 348 / 0 / 0 / 0 |
| gigValue/setGig | 339 | 14% | 0 / 6 / 24 / 23 / 52 / 234 |
| unit/weaken | 321 | 66% | 104 / 114 / 103 / 0 / 0 / 0 |
| unit/mustAttack | 320 | 66% | 144 / 113 / 63 / 0 / 0 / 0 |
| card/freePlay | 274 | 68% | 0 / 73 / 169 / 32 / 0 / 0 |
| unit/cantAttack | 214 | 60% | 59 / 80 / 74 / 1 / 0 / 0 |
| unit/stealMod | 167 | 69% | 26 / 79 / 62 / 0 / 0 / 0 |
| unit/sacrifice | 96 | 94% | 76 / 9 / 11 / 0 / 0 / 0 |
| unit/call | 45 | 100% | 0 / 24 / 21 / 0 / 0 / 0 |
| unit/equip | 21 | 67% | 0 / 1 / 13 / 7 / 0 / 0 |
| yesno/draw | 15 | 100% | 0 / 15 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 63% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 1811 attacks. Reacted to 847 (deck won 41% (37–44) n=629): stole 375, stoleNothing 128, attackerGone 4, targetGone 319, bothGone 21. Let 964 resolve (42% (37–46) n=456): stole 642, stoleNothing 6, attackerGone 7, targetGone 280, bothGone 29. Choices: play 203, endReact 1018, call 499, block 230.

## Discord 5k #7: Smasher / River / Viktor (RYY) — 968 games, 58% won, 44587 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Rockn' Rockerboy | attacked | 1485 | 65% (61–69) n=541 | 1467 → 1336 | 9% | 0 / 662 / 823 | 82% (78–86) n=343 | 68% (61–75) n=165 | 51% (45–57) n=287 |
| Johnny Silverhand: Never Stop Fighting | attacked | 1190 | 71% (67–75) n=449 | 859 → 791 | 8% | 0 / 193 / 997 | 85% (80–89) n=299 | 76% (67–83) n=104 | 56% (49–63) n=198 |
| Arasaka Emergency Radioport | sold | 1039 | 57% (54–61) n=713 | 1849 → 1039 | 44% | 324 / 352 / 363 | 70% (66–75) n=366 | 48% (42–55) n=225 | 42% (36–48) n=264 |
| Mandibular Upgrade | sold | 1039 | 58% (54–61) n=705 | 1199 → 1039 | 13% | 510 / 245 / 284 | 69% (64–74) n=368 | 49% (44–55) n=273 | 42% (36–49) n=198 |
| Meredith Stout: Stone Cold Corpo | played | 1009 | 59% (56–63) n=704 | 2005 → 986 | 51% | 258 / 425 / 326 | 70% (65–75) n=349 | 50% (44–56) n=251 | 50% (43–56) n=244 |
| 6th Street Recruits | attacked | 993 | 63% (58–67) n=434 | 1126 → 945 | 16% | 121 / 387 / 485 | 77% (71–81) n=253 | 59% (51–66) n=159 | 54% (47–60) n=217 |
| Rockn' Rockerboy | played | 938 | 60% (56–63) n=693 | 1254 → 936 | 25% | 378 / 318 / 242 | 74% (69–78) n=391 | 51% (44–57) n=226 | 39% (32–45) n=200 |
| Secondhand Bombus | played | 833 | 55% (51–59) n=629 | 2514 → 804 | 68% | 117 / 400 / 316 | 66% (61–70) n=404 | 35% (27–43) n=135 | 33% (27–41) n=174 |
| Zetatech Faceplate | sold | 825 | 58% (54–62) n=618 | 2454 → 825 | 66% | 146 / 323 / 356 | 72% (67–77) n=315 | 51% (43–59) n=150 | 42% (37–49) n=252 |
| Johnny Silverhand: Never Stop Fighting | played | 813 | 63% (59–67) n=633 | 1669 → 813 | 51% | 0 / 442 / 371 | 79% (74–83) n=335 | 57% (48–66) n=116 | 43% (37–49) n=258 |
| Mantis Blades | sold | 777 | 57% (53–61) n=602 | 1356 → 777 | 43% | 440 / 149 / 188 | 69% (64–74) n=314 | 46% (39–52) n=228 | 38% (30–46) n=136 |
| Meredith Stout: Stone Cold Corpo | attacked | 756 | 63% (58–68) n=417 | 1148 → 710 | 38% | 50 / 263 / 443 | 79% (74–83) n=269 | 60% (52–68) n=131 | 42% (34–50) n=145 |
| Adam Smasher: Ender of Legends | attacked | 734 | 56% (52–60) n=542 | 797 → 734 | 8% | 0 / 0 / 734 | 85% (80–89) n=259 | 65% (56–74) n=107 | 28% (23–34) n=274 |
| Adam Smasher: Ender of Legends | called | 731 | 56% (52–59) n=731 | 731 → 731 | 0% | 240 / 252 / 239 | 68% (63–72) n=490 | 30% (23–39) n=120 | 32% (25–41) n=121 |
| River Ward: Detective on the Hunt | called | 729 | 57% (53–60) n=729 | 758 → 729 | 4% | 273 / 268 / 188 | 67% (63–71) n=482 | 38% (30–46) n=137 | 34% (25–43) n=110 |

(28 more card uses in the JSON report.)

Legal but never taken: Johnny Silverhand: Never Stop Fighting (reaction, legal in 5 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24457 | 9% | 0 / 1911 / 6293 / 10976 / 5152 / 125 |
| gig/steal | 4639 | 37% | 405 / 855 / 2153 / 1218 / 8 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3339 | 65% | 0 / 1876 / 1439 / 24 / 0 / 0 |
| unit/equip | 2248 | 70% | 341 / 422 / 1292 / 193 / 0 / 0 |
| card/search | 2092 | 66% | 0 / 719 / 1349 / 22 / 2 / 0 |
| mulligan | 968 | 16% | 0 / 968 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 809 | 12% | 0 / 0 / 0 / 56 / 422 / 331 |
| unit/defeat | 574 | 42% | 69 / 143 / 345 / 17 / 0 / 0 |
| card/playFree | 545 | 86% | 282 / 188 / 75 / 0 / 0 / 0 |
| card/trash | 455 | 50% | 0 / 455 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 362 | 55% | 133 / 126 / 101 / 2 / 0 / 0 |
| unit/call | 93 | 100% | 0 / 13 / 80 / 0 / 0 / 0 |
| card/discard | 80 | 46% | 13 / 22 / 44 / 1 / 0 / 0 |
| yesno/call | 27 | 100% | 0 / 27 / 0 / 0 / 0 / 0 |
| yesno/draw | 12 | 100% | 0 / 12 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 10 | 50% | 0 / 10 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 5 | 0% | 0 / 5 / 0 / 0 / 0 / 0 |

Reaction windows: 2844 attacks. Reacted to 964 (deck won 52% (48–56) n=639): stole 329, stoleNothing 1, attackerGone 34, targetGone 570, bothGone 29, noneGone 1. Let 1880 resolve (55% (51–58) n=721): stole 1420, stoleNothing 23, attackerGone 11, targetGone 331, bothGone 95. Choices: ability 145, endReact 2171, block 597, call 426.

## Discord 5k #8: V / Smasher / Saburo (RRG) — 968 games, 58% won, 41848 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1461 | 61% (57–65) n=604 | 1780 → 1318 | 26% | 173 / 547 / 741 | 80% (76–85) n=307 | 58% (51–64) n=223 | 56% (51–61) n=384 |
| Detonate | sold | 884 | 59% (55–63) n=646 | 1377 → 884 | 36% | 407 / 242 / 235 | 67% (62–72) n=290 | 54% (47–60) n=233 | 50% (43–56) n=228 |
| Animals Wrecker | attacked | 862 | 73% (68–77) n=396 | 868 → 822 | 5% | 0 / 251 / 611 | 90% (85–94) n=192 | 84% (74–90) n=79 | 67% (62–72) n=281 |
| V: Streetkid | attacked | 847 | 45% (40–49) n=531 | 1057 → 847 | 20% | 100 / 304 / 443 | 63% (58–69) n=292 | 49% (39–60) n=91 | 30% (24–35) n=254 |
| Pepe Najarro: Working Doubles | played | 843 | 60% (56–64) n=648 | 1564 → 836 | 47% | 499 / 214 / 130 | 66% (61–71) n=290 | 57% (52–63) n=303 | 50% (42–59) n=131 |
| Yorinobu Arasaka: Steel Dragon | played | 840 | 64% (60–67) n=669 | 1125 → 840 | 25% | 0 / 344 / 496 | 80% (75–85) n=241 | 76% (66–83) n=98 | 53% (48–58) n=405 |
| Arasaka Emergency Radioport | sold | 805 | 58% (54–62) n=610 | 1437 → 805 | 44% | 332 / 236 / 237 | 70% (64–75) n=260 | 52% (45–59) n=197 | 50% (44–56) n=251 |
| Yorinobu Arasaka: Steel Dragon | attacked | 782 | 76% (72–79) n=463 | 787 → 733 | 7% | 0 / 0 / 782 | 95% (92–97) n=233 | 90% (83–95) n=104 | 63% (58–69) n=273 |
| MaxTac AV | attacked | 778 | 68% (63–73) n=380 | 872 → 746 | 14% | 0 / 402 / 376 | 83% (77–88) n=207 | 74% (64–82) n=84 | 62% (55–68) n=220 |
| Peace Offering | sold | 733 | 57% (53–61) n=584 | 1919 → 733 | 62% | 214 / 322 / 197 | 65% (59–71) n=238 | 58% (50–65) n=158 | 47% (41–53) n=264 |
| Saburo Arasaka: Stubborn Patriarch | called | 727 | 59% (55–62) n=727 | 727 → 727 | 0% | 296 / 265 / 166 | 67% (63–71) n=458 | 44% (36–52) n=135 | 46% (37–54) n=134 |
| Mantis Blades | sold | 719 | 58% (53–61) n=579 | 1067 → 719 | 33% | 473 / 97 / 149 | 68% (62–73) n=263 | 50% (44–57) n=237 | 49% (41–57) n=144 |
| Adam Smasher: Ender of Legends | called | 718 | 58% (54–61) n=718 | 718 → 718 | 0% | 302 / 256 / 160 | 68% (64–72) n=478 | 39% (31–47) n=131 | 35% (27–44) n=109 |
| V: Streetkid | called | 706 | 57% (54–61) n=706 | 706 → 706 | 0% | 289 / 272 / 145 | 63% (59–68) n=443 | 38% (29–47) n=112 | 55% (47–63) n=151 |
| Bonnie and Clyde | sold | 631 | 59% (55–64) n=505 | 2685 → 631 | 76% | 65 / 252 / 314 | 70% (64–77) n=186 | 60% (50–69) n=104 | 53% (47–59) n=273 |

(31 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22880 | 8% | 0 / 2176 / 6059 / 9021 / 5452 / 172 |
| gig/steal | 5658 | 29% | 342 / 816 / 2439 / 2042 / 19 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 1960 | 67% | 0 / 1358 / 592 / 10 / 0 / 0 |
| unit/defeat | 1134 | 65% | 393 / 345 / 380 / 16 / 0 / 0 |
| unit/ready | 1046 | 79% | 0 / 568 / 467 / 11 / 0 / 0 |
| mulligan | 968 | 31% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 941 | 63% | 312 / 321 / 257 / 50 / 1 / 0 |
| card/playFree | 785 | 63% | 0 / 293 / 474 / 18 / 0 / 0 |
| gig/swapGive | 533 | 33% | 0 / 32 / 419 / 80 / 2 / 0 |
| gig/swapTake | 423 | 53% | 102 / 133 / 118 / 70 / 0 / 0 |
| gigValue/adjust | 401 | 10% | 0 / 21 / 146 / 28 / 99 / 107 |
| unit/equip | 333 | 85% | 86 / 127 / 104 / 16 / 0 / 0 |
| gigValue/setGig | 290 | 10% | 0 / 0 / 9 / 31 / 69 / 181 |
| unit/spend | 225 | 71% | 110 / 76 / 39 / 0 / 0 / 0 |
| unit/sacrifice | 105 | 83% | 66 / 25 / 14 / 0 / 0 / 0 |
| unit/call | 86 | 100% | 0 / 22 / 64 / 0 / 0 / 0 |
| yesno/call | 86 | 100% | 0 / 86 / 0 / 0 / 0 / 0 |
| card/discard | 64 | 44% | 10 / 20 / 29 / 5 / 0 / 0 |
| card/defeat | 39 | 100% | 37 / 2 / 0 / 0 / 0 / 0 |
| yesno/draw | 9 | 100% | 0 / 9 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 14% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 1835 attacks. Reacted to 616 (deck won 52% (48–57) n=487): stole 322, stoleNothing 1, attackerGone 7, targetGone 258, bothGone 28. Let 1219 resolve (59% (55–63) n=523): stole 942, stoleNothing 5, attackerGone 6, targetGone 225, bothGone 41. Choices: call 429, endReact 1307, block 211, play 13.

## Fills up Discard super quickly then heavily discounted Trauma Team Operatives and high power Rockerboys fill the board. — 968 games, 47% won, 43559 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Rockn' Rockerboy | attacked | 1553 | 52% (48–56) n=589 | 1593 → 1378 | 13% | 0 / 679 / 874 | 67% (62–72) n=341 | 60% (53–67) n=173 | 46% (40–51) n=358 |
| Johnny Silverhand: Never Stop Fighting | attacked | 1088 | 55% (50–59) n=443 | 802 → 734 | 8% | 0 / 140 / 948 | 76% (70–81) n=231 | 73% (64–81) n=101 | 38% (32–44) n=248 |
| Shattered Memories | sold | 968 | 48% (44–52) n=700 | 2504 → 968 | 61% | 175 / 365 / 428 | 59% (54–65) n=297 | 51% (44–58) n=177 | 38% (33–43) n=345 |
| Rockn' Rockerboy | played | 958 | 49% (46–53) n=697 | 1259 → 957 | 24% | 405 / 304 / 249 | 61% (56–66) n=349 | 46% (39–52) n=237 | 35% (29–41) n=252 |
| All is Lost | sold | 912 | 46% (43–50) n=674 | 1078 → 912 | 15% | 518 / 180 / 214 | 50% (45–56) n=325 | 43% (37–49) n=263 | 40% (34–47) n=213 |
| V: Streetkid | attacked | 900 | 40% (36–44) n=567 | 1084 → 900 | 17% | 92 / 198 / 610 | 56% (50–61) n=272 | 55% (47–64) n=119 | 26% (21–31) n=307 |
| Muamar Reyes: El Capitán | ability | 845 | 42% (38–46) n=565 | 2976 → 845 | 72% | 19 / 106 / 720 | 66% (60–71) n=320 | 31% (23–40) n=111 | 14% (10–18) n=262 |
| 6th Street Recruits | attacked | 824 | 51% (46–56) n=420 | 1026 → 785 | 23% | 113 / 272 / 439 | 76% (69–82) n=157 | 53% (45–61) n=153 | 42% (36–48) n=255 |
| Trauma Team Operatives | played | 785 | 47% (43–51) n=582 | 1852 → 732 | 60% | 47 / 236 / 502 | 60% (54–66) n=258 | 50% (41–59) n=112 | 33% (28–39) n=297 |
| Bonnie and Clyde | sold | 777 | 49% (45–53) n=584 | 2659 → 777 | 71% | 127 / 289 / 361 | 62% (56–68) n=236 | 51% (43–59) n=142 | 35% (30–41) n=302 |
| Johnny Silverhand: Rocking Renegade | called | 732 | 48% (44–51) n=732 | 732 → 732 | 0% | 306 / 224 / 202 | 57% (52–61) n=449 | 46% (37–55) n=118 | 24% (18–31) n=165 |
| V: Streetkid | called | 731 | 49% (45–52) n=731 | 731 → 731 | 0% | 328 / 230 / 173 | 55% (51–60) n=431 | 43% (35–51) n=152 | 36% (29–44) n=148 |
| Johnny Silverhand: Never Stop Fighting | played | 700 | 48% (44–52) n=568 | 1898 → 700 | 63% | 0 / 312 / 388 | 65% (59–71) n=213 | 50% (41–60) n=101 | 36% (31–42) n=316 |
| Muamar Reyes: El Capitán | called | 683 | 48% (44–51) n=683 | 683 → 683 | 0% | 298 / 210 / 175 | 54% (50–59) n=436 | 47% (38–57) n=106 | 28% (21–36) n=141 |
| Johnny Silverhand: Rocking Renegade | ability | 674 | 45% (41–49) n=500 | 2600 → 674 | 74% | 1 / 99 / 574 | 67% (61–72) n=264 | 41% (31–51) n=91 | 20% (15–26) n=229 |

(33 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 25186 | 8% | 0 / 2103 / 6459 / 8711 / 7559 / 354 |
| gig/steal | 4925 | 27% | 224 / 672 / 2176 / 1812 / 41 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2611 | 61% | 0 / 1621 / 983 / 7 / 0 / 0 |
| gigValue/adjust | 1515 | 9% | 0 / 8 / 123 / 60 / 843 / 481 |
| card/search | 1368 | 70% | 377 / 549 / 406 / 35 / 1 / 0 |
| mulligan | 968 | 31% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/muamarCall | 885 | 71% | 0 / 885 / 0 / 0 / 0 / 0 |
| unit/lagAttack | 674 | 85% | 95 / 195 / 368 / 16 / 0 / 0 |
| unit/protect | 608 | 51% | 157 / 249 / 195 / 7 / 0 / 0 |
| unit/defeat | 520 | 80% | 281 / 183 / 56 / 0 / 0 / 0 |
| card/defeatGear | 174 | 83% | 0 / 119 / 54 / 1 / 0 / 0 |
| unit/sacrifice | 95 | 83% | 57 / 15 / 23 / 0 / 0 / 0 |
| card/discard | 65 | 32% | 4 / 12 / 47 / 2 / 0 / 0 |
| yesno/draw | 61 | 100% | 0 / 61 / 0 / 0 / 0 / 0 |
| card/defeat | 24 | 75% | 15 / 6 / 3 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 50% | 0 / 8 / 0 / 0 / 0 / 0 |

Reaction windows: 2337 attacks. Reacted to 872 (deck won 41% (37–45) n=620): stole 340, stoleNothing 3, attackerGone 17, targetGone 407, bothGone 34, noneGone 71. Let 1465 resolve (46% (42–50) n=607): stole 1049, stoleNothing 10, attackerGone 8, targetGone 367, bothGone 31. Choices: endReact 1604, call 551, block 449, play 7.

## Gear'n'Go — 968 games, 32% won, 40437 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Goro Takemura: Hands Unclean | attacked | 1249 | 33% (30–36) n=762 | 1728 → 1248 | 28% | 66 / 421 / 762 | 51% (46–56) n=371 | 45% (37–53) n=148 | 19% (16–23) n=390 |
| Dexter DeShawn: One Last Chance | attacked | 1098 | 37% (33–41) n=511 | 1445 → 987 | 32% | 87 / 432 / 579 | 58% (51–64) n=226 | 44% (37–52) n=170 | 28% (23–33) n=319 |
| Dexter DeShawn: One Last Chance | played | 1015 | 33% (30–37) n=703 | 1349 → 983 | 27% | 443 / 273 / 299 | 40% (35–45) n=343 | 31% (26–37) n=277 | 21% (17–27) n=228 |
| Corpo Security | played | 1011 | 32% (29–36) n=712 | 1551 → 965 | 38% | 445 / 282 / 284 | 40% (36–45) n=378 | 28% (22–34) n=227 | 18% (13–23) n=245 |
| Corporate Surveillance | sold | 1008 | 31% (28–35) n=709 | 1780 → 1008 | 43% | 341 / 374 / 293 | 39% (34–45) n=303 | 33% (27–39) n=219 | 23% (19–28) n=317 |
| Mandibular Upgrade | sold | 1007 | 31% (27–34) n=720 | 1177 → 1007 | 14% | 538 / 212 / 257 | 35% (30–40) n=350 | 31% (26–36) n=279 | 20% (16–26) n=222 |
| Caliber: Totentanz's Top Dog | played | 946 | 30% (27–34) n=695 | 2051 → 946 | 54% | 171 / 325 / 450 | 42% (36–47) n=302 | 31% (25–38) n=171 | 17% (13–21) n=347 |
| Riot Shield | sold | 926 | 31% (28–35) n=668 | 1545 → 926 | 40% | 397 / 287 / 242 | 36% (31–42) n=302 | 33% (28–40) n=239 | 18% (14–24) n=260 |
| Goro Takemura: Losing His Way | played | 877 | 29% (26–33) n=645 | 2316 → 844 | 64% | 236 / 240 / 401 | 43% (38–49) n=272 | 28% (22–34) n=202 | 16% (12–21) n=266 |
| Goro Takemura: Hands Unclean | Go Solo (self-paid 864) | 864 | 32% (29–35) n=864 | 1443 → 864 | 40% | 106 / 390 / 368 | 47% (42–53) n=317 | 33% (26–40) n=159 | 19% (16–24) n=388 |
| Goro Takemura: Losing His Way | attacked | 819 | 34% (30–38) n=461 | 936 → 755 | 19% | 31 / 276 / 512 | 62% (54–69) n=153 | 46% (37–55) n=118 | 22% (18–28) n=298 |
| Caliber: Totentanz's Top Dog | attacked | 812 | 34% (30–38) n=490 | 957 → 779 | 19% | 0 / 284 / 528 | 63% (56–70) n=168 | 51% (41–60) n=102 | 22% (18–27) n=323 |
| Sandevistan | sold | 778 | 30% (26–34) n=596 | 1598 → 778 | 51% | 364 / 211 / 203 | 38% (32–43) n=294 | 32% (26–39) n=183 | 16% (12–22) n=205 |
| Goro Takemura: Hands Unclean | called | 709 | 33% (29–36) n=709 | 709 → 709 | 0% | 353 / 224 / 132 | 39% (34–44) n=376 | 30% (24–37) n=189 | 21% (15–28) n=144 |
| Panam Palmer: Nomad Cavalry | called | 704 | 32% (28–35) n=704 | 704 → 704 | 0% | 324 / 235 / 145 | 39% (34–44) n=377 | 28% (22–35) n=189 | 17% (12–25) n=138 |

(31 more card uses in the JSON report.)

Legal but never taken: Goro Takemura: Hands Unclean (Legend play, legal in 1443 turns), Dexter DeShawn: One Last Chance (reaction, legal in 10 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22706 | 9% | 0 / 1440 / 5906 / 9406 / 5845 / 109 |
| react | 4058 | 66% | 0 / 2294 / 1734 / 30 / 0 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3461 | 32% | 156 / 504 / 1520 / 1257 / 24 / 0 |
| gigValue/adjust | 2301 | 40% | 0 / 0 / 235 / 462 / 1257 / 347 |
| mulligan | 968 | 6% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/equip | 880 | 75% | 126 / 183 / 543 / 28 / 0 / 0 |
| unit/defeat | 822 | 60% | 290 / 211 / 308 / 13 / 0 / 0 |
| unit/ready | 601 | 60% | 233 / 229 / 139 / 0 / 0 / 0 |
| unit/pump | 406 | 45% | 83 / 121 / 197 / 5 / 0 / 0 |
| card/discard | 145 | 58% | 19 / 34 / 88 / 4 / 0 / 0 |
| card/defeatGear | 109 | 74% | 0 / 71 / 38 / 0 / 0 / 0 |
| unit/sacrifice | 81 | 85% | 48 / 18 / 15 / 0 / 0 / 0 |
| yesno/draw | 9 | 100% | 0 / 9 / 0 / 0 / 0 / 0 |
| card/moveGear | 8 | 100% | 8 / 0 / 0 / 0 / 0 / 0 |
| unit/spend | 5 | 60% | 2 / 2 / 1 / 0 / 0 / 0 |
| mode/foolOnTheHill | 3 | 33% | 0 / 3 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 3536 attacks. Reacted to 1136 (deck won 30% (27–34) n=738): fizzled 35, stole 351, stoleNothing 1, attackerGone 52, targetGone 650, bothGone 46, noneGone 1. Let 2400 resolve (29% (26–32) n=781): stole 1654, stoleNothing 13, attackerGone 9, targetGone 679, bothGone 45. Choices: endReact 2698, block 696, call 615, ability 49.

## GRY Trauma Team — 968 games, 41% won, 48526 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1449 | 46% (42–50) n=581 | 1594 → 1308 | 18% | 152 / 545 / 752 | 65% (59–70) n=292 | 50% (43–56) n=235 | 37% (33–43) n=355 |
| Pepe Najarro: Working Doubles | attacked | 1334 | 45% (41–50) n=574 | 1537 → 1234 | 20% | 102 / 506 / 726 | 64% (58–69) n=274 | 50% (44–57) n=206 | 36% (31–41) n=358 |
| V: Streetkid | attacked | 1182 | 39% (36–43) n=729 | 1501 → 1182 | 21% | 91 / 331 / 760 | 56% (51–61) n=374 | 49% (41–57) n=139 | 26% (22–30) n=393 |
| 6th Street Recruits | played | 1004 | 43% (39–46) n=702 | 1728 → 986 | 43% | 444 / 217 / 343 | 52% (46–57) n=314 | 43% (37–49) n=276 | 29% (24–35) n=271 |
| Padre: Man of the Cross | ability | 979 | 34% (30–37) n=629 | 3377 → 979 | 71% | 6 / 185 / 788 | 53% (48–58) n=346 | 18% (12–26) n=123 | 10% (7–14) n=325 |
| Pepe Najarro: Working Doubles | played | 975 | 43% (39–47) n=691 | 1793 → 963 | 46% | 422 / 225 / 328 | 49% (44–54) n=336 | 41% (35–47) n=259 | 31% (26–37) n=248 |
| Meredith Stout: Stone Cold Corpo | played | 965 | 43% (40–47) n=698 | 2293 → 939 | 59% | 188 / 252 / 525 | 60% (54–66) n=261 | 42% (35–48) n=224 | 33% (28–38) n=331 |
| Trauma Team Operatives | played | 957 | 40% (37–44) n=675 | 1758 → 904 | 49% | 39 / 400 / 518 | 52% (47–58) n=327 | 38% (30–47) n=118 | 28% (24–33) n=345 |
| Augmented Negotiators | played | 945 | 42% (39–46) n=694 | 2197 → 908 | 59% | 170 / 349 / 426 | 58% (52–64) n=264 | 36% (29–42) n=211 | 33% (28–38) n=329 |
| Muamar Reyes: El Capitán | ability | 921 | 35% (31–39) n=614 | 3168 → 921 | 71% | 6 / 187 / 728 | 56% (50–61) n=340 | 16% (10–23) n=115 | 9% (6–12) n=309 |
| Trauma Team Operatives | attacked | 905 | 44% (40–48) n=485 | 937 → 812 | 13% | 0 / 175 / 730 | 71% (65–77) n=214 | 56% (46–65) n=97 | 31% (26–36) n=311 |
| The Heist | sold | 887 | 41% (38–45) n=653 | 1727 → 887 | 49% | 285 / 350 / 252 | 47% (42–53) n=320 | 39% (32–46) n=184 | 32% (26–37) n=275 |
| Detonate | sold | 868 | 43% (39–47) n=646 | 1424 → 868 | 39% | 384 / 258 / 226 | 48% (43–54) n=328 | 41% (35–48) n=224 | 35% (29–42) n=215 |
| All is Lost | sold | 830 | 38% (34–42) n=626 | 1274 → 830 | 35% | 379 / 247 / 204 | 44% (38–49) n=294 | 41% (35–48) n=229 | 24% (19–31) n=213 |
| Johnny Silverhand: Never Stop Fighting | attacked | 828 | 54% (48–59) n=339 | 640 → 566 | 12% | 0 / 196 / 632 | 75% (69–81) n=175 | 72% (60–81) n=71 | 41% (34–48) n=190 |

(29 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 26766 | 9% | 0 / 1520 / 6011 / 9574 / 9192 / 469 |
| gig/steal | 4799 | 31% | 237 / 777 / 2067 / 1671 / 47 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3781 | 59% | 0 / 2296 / 1456 / 29 / 0 / 0 |
| gigValue/adjust | 1650 | 10% | 0 / 0 / 2 / 104 / 932 / 612 |
| gigValue/setGig | 1262 | 8% | 0 / 0 / 13 / 123 / 300 / 826 |
| unit/spend | 1068 | 62% | 418 / 314 / 332 / 4 / 0 / 0 |
| mulligan | 968 | 10% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 928 | 77% | 468 / 230 / 140 / 82 / 8 / 0 |
| mode/mode | 927 | 61% | 0 / 927 / 0 / 0 / 0 / 0 |
| mode/muamarCall | 900 | 80% | 0 / 900 / 0 / 0 / 0 / 0 |
| unit/protect | 703 | 58% | 222 / 280 / 198 / 3 / 0 / 0 |
| unit/equip | 465 | 85% | 85 / 159 / 181 / 40 / 0 / 0 |
| unit/ready | 103 | 100% | 0 / 103 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 91 | 79% | 56 / 25 / 10 / 0 / 0 / 0 |
| yesno/draw | 82 | 100% | 0 / 82 / 0 / 0 / 0 / 0 |
| card/defeat | 77 | 95% | 64 / 12 / 1 / 0 / 0 / 0 |
| card/discard | 64 | 59% | 15 / 10 / 32 / 7 / 0 / 0 |
| yesno/playFree | 13 | 100% | 0 / 13 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 71% | 0 / 7 / 0 / 0 / 0 / 0 |

Reaction windows: 3290 attacks. Reacted to 1295 (deck won 38% (35–42) n=769): stole 457, attackerGone 25, targetGone 639, bothGone 50, noneGone 124. Let 1995 resolve (42% (38–46) n=684): stole 1379, stoleNothing 8, attackerGone 10, targetGone 525, bothGone 73. Choices: endReact 2240, call 738, block 774, play 29.

## Keep 'Em Guessing — 968 games, 21% won, 43168 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Jackie Welles: Ride or Die Choom | attacked | 1186 | 31% (27–35) n=525 | 1092 → 1063 | 3% | 0 / 297 / 889 | 63% (56–70) n=180 | 46% (37–56) n=106 | 24% (20–29) n=414 |
| Viktor Vektor: You Might Feel a Little Pinch | played | 1084 | 21% (19–24) n=739 | 1328 → 1046 | 21% | 456 / 338 / 290 | 29% (25–34) n=377 | 17% (13–22) n=279 | 12% (9–17) n=248 |
| Viktor Vektor: You Might Feel a Little Pinch | attacked | 1032 | 22% (19–26) n=558 | 1317 → 958 | 27% | 150 / 437 / 445 | 39% (33–46) n=215 | 25% (19–31) n=187 | 17% (13–21) n=345 |
| Augmented Negotiators | played | 1002 | 21% (18–24) n=714 | 1681 → 959 | 43% | 275 / 385 / 342 | 31% (26–37) n=313 | 16% (12–22) n=227 | 12% (9–16) n=302 |
| Jackie Welles: Ride or Die Choom | played | 984 | 26% (23–29) n=690 | 1306 → 984 | 25% | 0 / 607 / 377 | 37% (32–43) n=335 | 26% (19–34) n=131 | 16% (13–20) n=371 |
| Mandibular Upgrade | sold | 977 | 21% (19–25) n=690 | 1121 → 977 | 13% | 508 / 241 / 228 | 30% (25–35) n=334 | 18% (13–23) n=250 | 10% (7–15) n=240 |
| Sketchy Ripper | played | 953 | 22% (19–25) n=679 | 1385 → 909 | 34% | 494 / 172 / 287 | 31% (26–36) n=363 | 15% (11–21) n=215 | 9% (6–13) n=209 |
| Corporate Surveillance | sold | 949 | 19% (17–22) n=678 | 1637 → 949 | 42% | 340 / 350 / 259 | 26% (21–31) n=322 | 15% (11–20) n=208 | 13% (9–17) n=284 |
| Secondhand Bombus | played | 868 | 22% (19–26) n=644 | 2113 → 838 | 60% | 193 / 343 / 332 | 28% (24–33) n=370 | 23% (17–31) n=150 | 11% (8–16) n=210 |
| River Ward: Detective on the Hunt | called | 779 | 21% (18–24) n=779 | 815 → 779 | 4% | 410 / 228 / 141 | 25% (22–30) n=428 | 18% (13–24) n=213 | 10% (6–16) n=138 |
| Goro Takemura: Vengeful Bodyguard | called | 766 | 21% (19–24) n=766 | 809 → 766 | 5% | 396 / 216 / 154 | 29% (25–34) n=414 | 14% (10–20) n=211 | 9% (5–15) n=141 |
| Live with the Aftermath | played | 753 | 20% (17–23) n=573 | 1566 → 731 | 53% | 307 / 264 / 182 | 28% (23–33) n=311 | 12% (8–18) n=161 | 9% (6–15) n=170 |
| Kiroshi Optics | sold | 753 | 21% (18–25) n=585 | 1173 → 753 | 36% | 407 / 145 / 201 | 26% (22–32) n=291 | 19% (14–25) n=193 | 16% (12–22) n=188 |
| Dum Dum: Maelstrom Triggerman | called | 746 | 22% (19–25) n=746 | 778 → 746 | 4% | 430 / 198 / 118 | 29% (25–34) n=393 | 12% (9–17) n=237 | 16% (10–23) n=116 |
| Sketchy Ripper | attacked | 739 | 26% (22–30) n=425 | 1301 → 694 | 47% | 140 / 264 / 335 | 35% (29–42) n=205 | 30% (22–38) n=122 | 17% (13–23) n=209 |

(31 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24249 | 10% | 0 / 1314 / 5841 / 10750 / 6132 / 212 |
| react | 4101 | 64% | 0 / 2174 / 1897 / 30 / 0 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3568 | 35% | 228 / 594 / 1334 / 1377 / 35 / 0 |
| unit/equip | 1236 | 78% | 232 / 282 / 604 / 118 / 0 / 0 |
| mulligan | 968 | 6% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/ready | 828 | 76% | 0 / 453 / 371 / 4 / 0 / 0 |
| unit/blocker | 641 | 70% | 298 / 235 / 104 / 4 / 0 / 0 |
| card/discard | 572 | 46% | 11 / 90 / 387 / 83 / 1 / 0 |
| unit/pump | 482 | 51% | 140 / 163 / 171 / 8 / 0 / 0 |
| card/search | 480 | 85% | 0 / 333 / 147 / 0 / 0 / 0 |
| unit/sacrifice | 420 | 65% | 190 / 157 / 73 / 0 / 0 / 0 |
| gigValue/adjust | 419 | 22% | 0 / 0 / 5 / 75 / 251 / 88 |
| card/trash | 371 | 53% | 0 / 371 / 0 / 0 / 0 / 0 |
| card/playFree | 313 | 93% | 239 / 66 / 8 / 0 / 0 / 0 |
| gigValue/setGig | 303 | 10% | 0 / 0 / 15 / 45 / 60 / 183 |
| card/look | 175 | 100% | 94 / 66 / 15 / 0 / 0 / 0 |
| card/defeatGear | 140 | 89% | 0 / 108 / 32 / 0 / 0 / 0 |
| yesno/draw | 12 | 100% | 0 / 12 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 10 | 30% | 0 / 10 / 0 / 0 / 0 / 0 |
| unit/spend | 7 | 14% | 1 / 3 / 3 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 100% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 3541 attacks. Reacted to 1207 (deck won 19% (16–22) n=730): stole 302, stoleNothing 3, attackerGone 9, targetGone 864, bothGone 28, noneGone 1. Let 2334 resolve (20% (18–23) n=730): stole 1836, stoleNothing 17, attackerGone 4, targetGone 421, bothGone 56. Choices: call 473, block 866, endReact 2621, ability 141.

## Ladder S1 #1: V / Smasher / Padre (RRG) — 968 games, 63% won, 44847 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1403 | 67% (63–70) n=593 | 1658 → 1271 | 23% | 109 / 528 / 766 | 84% (79–87) n=305 | 68% (61–74) n=196 | 61% (56–66) n=380 |
| Pepe Najarro: Working Doubles | attacked | 1358 | 64% (60–68) n=585 | 1600 → 1250 | 22% | 132 / 503 / 723 | 83% (78–87) n=291 | 66% (60–72) n=224 | 56% (51–61) n=360 |
| Animals Wrecker | attacked | 1229 | 72% (68–76) n=519 | 1182 → 1121 | 5% | 0 / 331 / 898 | 92% (88–95) n=249 | 86% (80–91) n=133 | 67% (62–71) n=396 |
| V: Streetkid | attacked | 853 | 54% (49–58) n=531 | 1028 → 853 | 17% | 106 / 260 / 487 | 65% (60–70) n=302 | 69% (59–77) n=96 | 41% (35–47) n=233 |
| Peace Offering | sold | 848 | 61% (57–64) n=644 | 1737 → 848 | 51% | 324 / 339 / 185 | 65% (59–70) n=293 | 60% (53–66) n=194 | 56% (50–62) n=269 |
| Pepe Najarro: Working Doubles | played | 845 | 63% (59–66) n=637 | 1752 → 835 | 52% | 434 / 195 / 216 | 73% (68–78) n=305 | 58% (52–64) n=286 | 51% (43–58) n=158 |
| Animals Wrecker | played | 844 | 67% (63–70) n=641 | 1259 → 844 | 33% | 0 / 591 / 253 | 70% (64–75) n=261 | 76% (68–83) n=130 | 61% (56–66) n=351 |
| 6th Street Recruits | played | 838 | 65% (61–68) n=640 | 1767 → 834 | 53% | 459 / 189 / 190 | 74% (69–79) n=303 | 61% (55–66) n=267 | 51% (44–59) n=172 |
| Yorinobu Arasaka: Steel Dragon | played | 811 | 66% (63–70) n=625 | 1039 → 811 | 22% | 0 / 339 / 472 | 84% (78–88) n=209 | 72% (62–80) n=103 | 57% (52–62) n=395 |
| Yorinobu Arasaka: Steel Dragon | attacked | 801 | 72% (68–76) n=462 | 830 → 746 | 10% | 0 / 0 / 801 | 92% (88–95) n=236 | 84% (76–90) n=95 | 58% (52–64) n=276 |
| Padre: Man of the Cross | ability | 779 | 52% (48–57) n=557 | 3153 → 779 | 75% | 18 / 127 / 634 | 77% (72–81) n=306 | 24% (16–34) n=87 | 28% (23–34) n=251 |
| Memory Relapse | sold | 740 | 62% (58–66) n=573 | 2417 → 740 | 69% | 94 / 283 / 363 | 72% (66–78) n=211 | 67% (59–75) n=138 | 55% (49–60) n=310 |
| Mantis Blades | sold | 730 | 61% (57–65) n=604 | 1026 → 730 | 29% | 455 / 126 / 149 | 69% (63–74) n=279 | 56% (50–63) n=239 | 51% (44–59) n=158 |
| V: Streetkid | called | 706 | 62% (58–65) n=706 | 706 → 706 | 0% | 332 / 198 / 176 | 65% (60–69) n=451 | 58% (49–66) n=125 | 55% (47–64) n=130 |
| Adam Smasher: Ender of Legends | called | 704 | 64% (60–67) n=704 | 704 → 704 | 0% | 316 / 180 / 208 | 72% (68–76) n=470 | 57% (48–66) n=110 | 39% (31–47) n=124 |

(36 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1829 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24987 | 9% | 0 / 2036 / 6598 / 9047 / 7067 / 239 |
| gig/steal | 5722 | 30% | 269 / 747 / 2563 / 2119 / 24 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 1995 | 58% | 0 / 1285 / 701 / 9 / 0 / 0 |
| unit/defeat | 1108 | 66% | 408 / 357 / 331 / 12 / 0 / 0 |
| mulligan | 968 | 18% | 0 / 968 / 0 / 0 / 0 / 0 |
| gigValue/setGig | 936 | 10% | 0 / 2 / 16 / 104 / 227 / 587 |
| mode/mode | 882 | 52% | 0 / 882 / 0 / 0 / 0 / 0 |
| card/search | 881 | 66% | 303 / 313 / 223 / 41 / 1 / 0 |
| card/playFree | 791 | 55% | 0 / 174 / 562 / 55 / 0 / 0 |
| unit/spend | 703 | 78% | 414 / 208 / 80 / 1 / 0 / 0 |
| unit/equip | 605 | 85% | 78 / 172 / 301 / 54 / 0 / 0 |
| gigValue/adjust | 550 | 6% | 0 / 14 / 96 / 13 / 64 / 363 |
| unit/ready | 359 | 94% | 0 / 292 / 67 / 0 / 0 / 0 |
| unit/adrenaline | 213 | 64% | 92 / 82 / 39 / 0 / 0 / 0 |
| unit/sacrifice | 106 | 79% | 62 / 21 / 22 / 1 / 0 / 0 |
| card/discard | 73 | 58% | 18 / 15 / 35 / 5 / 0 / 0 |
| unit/pump | 51 | 69% | 15 / 18 / 18 / 0 / 0 / 0 |
| card/defeat | 20 | 100% | 20 / 0 / 0 / 0 / 0 / 0 |
| yesno/draw | 15 | 100% | 0 / 15 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 71% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 1860 attacks. Reacted to 787 (deck won 59% (55–63) n=593): stole 458, stoleNothing 3, attackerGone 43, targetGone 241, bothGone 42. Let 1073 resolve (63% (59–67) n=497): stole 730, stoleNothing 12, attackerGone 13, targetGone 278, bothGone 40. Choices: call 589, endReact 1160, block 185, play 61.

## Ladder S1 #10: Jackie / Judy / Hanako (BBG) — 968 games, 49% won, 51330 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Jacked-In Voodoo Boy | played | 1478 | 51% (48–55) n=861 | 1843 → 1348 | 27% | 740 / 358 / 380 | 68% (64–72) n=502 | 41% (36–46) n=371 | 19% (14–25) n=183 |
| Jacked-In Voodoo Boy | attacked | 1476 | 53% (49–57) n=653 | 1424 → 1257 | 12% | 294 / 599 / 583 | 70% (66–74) n=403 | 52% (46–59) n=239 | 35% (30–41) n=287 |
| Delamain: Rideshare AI | played | 1091 | 49% (45–52) n=739 | 2603 → 1022 | 61% | 305 / 427 / 359 | 64% (59–68) n=422 | 41% (35–47) n=258 | 18% (14–24) n=201 |
| Peace Offering | sold | 995 | 48% (44–52) n=727 | 1565 → 995 | 36% | 469 / 220 / 306 | 63% (58–68) n=340 | 43% (37–49) n=283 | 31% (26–38) n=220 |
| Lizzy Wizzy: Delicate Weapon | played | 924 | 49% (46–53) n=684 | 2785 → 915 | 67% | 69 / 426 / 429 | 68% (62–72) n=345 | 49% (41–57) n=161 | 24% (19–29) n=293 |
| Chrome Reverie | sold | 913 | 51% (47–55) n=664 | 1614 → 913 | 43% | 392 / 240 / 281 | 64% (58–69) n=341 | 50% (44–57) n=227 | 30% (24–37) n=197 |
| Trust No One | sold | 858 | 49% (45–53) n=645 | 1455 → 858 | 41% | 315 / 222 / 321 | 67% (61–72) n=300 | 46% (40–53) n=230 | 25% (20–31) n=211 |
| Judy Álvarez: Braindance Maestro | ability | 856 | 46% (42–50) n=589 | 3230 → 856 | 73% | 56 / 289 / 511 | 65% (60–70) n=348 | 36% (28–45) n=124 | 11% (7–15) n=234 |
| Maman Brigitte: Spirit of Death | played | 856 | 54% (50–58) n=667 | 1280 → 855 | 33% | 305 / 275 / 276 | 70% (65–75) n=359 | 48% (41–55) n=207 | 28% (22–35) n=179 |
| Nocturne OP55 N1 | sold | 829 | 47% (43–51) n=617 | 1972 → 829 | 58% | 268 / 259 / 302 | 58% (53–64) n=320 | 50% (42–57) n=165 | 22% (17–28) n=223 |
| Placide: Voodoo Sentinel | played | 810 | 50% (46–54) n=660 | 1013 → 810 | 20% | 0 / 0 / 810 | 79% (74–84) n=300 | 58% (48–68) n=91 | 23% (19–27) n=344 |
| Maman Brigitte: Spirit of Death | attacked | 807 | 60% (55–64) n=467 | 967 → 767 | 21% | 0 / 411 / 396 | 83% (78–87) n=249 | 69% (60–77) n=123 | 40% (34–47) n=215 |
| Les Élémens | played | 786 | 49% (45–54) n=592 | 1772 → 783 | 56% | 246 / 350 / 190 | 68% (63–73) n=309 | 44% (37–51) n=192 | 26% (20–33) n=183 |
| Hanako Arasaka: Daughter of the Emperor | ability | 770 | 41% (37–45) n=518 | 3256 → 770 | 76% | 45 / 249 / 476 | 66% (60–72) n=260 | 35% (27–44) n=128 | 10% (7–15) n=236 |
| Hanako Arasaka: Daughter of the Emperor | called | 757 | 51% (47–54) n=757 | 757 → 757 | 0% | 303 / 367 / 87 | 63% (59–68) n=440 | 36% (30–42) n=235 | 24% (16–35) n=82 |

(25 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24032 | 9% | 0 / 1914 / 5771 / 9648 / 6314 / 385 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3441 | 36% | 370 / 513 / 1424 / 1127 / 7 / 0 |
| gigValue/adjust | 2842 | 25% | 0 / 77 / 870 / 1227 / 578 / 90 |
| unit/bottomdeck | 2562 | 72% | 1450 / 553 / 554 / 5 / 0 / 0 |
| card/discard | 2267 | 42% | 186 / 592 / 1220 / 267 / 2 / 0 |
| card/search | 2194 | 58% | 0 / 460 / 1734 / 0 / 0 / 0 |
| unit/pump | 2032 | 63% | 651 / 600 / 746 / 35 / 0 / 0 |
| react | 1514 | 54% | 0 / 1105 / 407 / 2 / 0 / 0 |
| mulligan | 968 | 37% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/freePlay | 874 | 59% | 0 / 172 / 527 / 172 / 3 / 0 |
| gig/swapGive | 770 | 37% | 37 / 69 / 402 / 262 / 0 / 0 |
| gig/swapTake | 770 | 36% | 67 / 74 / 344 / 282 / 3 / 0 |
| yesno/discardFor | 605 | 100% | 0 / 605 / 0 / 0 / 0 / 0 |
| yesno/addToHand | 586 | 100% | 0 / 586 / 0 / 0 / 0 / 0 |
| unit/weaken | 415 | 69% | 181 / 123 / 110 / 1 / 0 / 0 |
| unit/cantAttack | 370 | 67% | 155 / 119 / 96 / 0 / 0 / 0 |
| gigValue/setGig | 342 | 15% | 0 / 9 / 25 / 35 / 70 / 203 |
| mode/mode | 303 | 84% | 0 / 50 / 253 / 0 / 0 / 0 |
| unit/spend | 218 | 61% | 78 / 87 / 53 / 0 / 0 / 0 |
| unit/call | 153 | 100% | 0 / 73 / 80 / 0 / 0 / 0 |
| unit/sacrifice | 91 | 95% | 62 / 22 / 7 / 0 / 0 / 0 |
| card/discardForNothing | 75 | 0% | 0 / 15 / 40 / 20 / 0 / 0 |
| yesno/draw | 23 | 100% | 0 / 23 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 11 | 64% | 0 / 11 / 0 / 0 / 0 / 0 |

Reaction windows: 1419 attacks. Reacted to 647 (deck won 43% (38–47) n=520): stole 299, stoleNothing 3, targetGone 339, bothGone 6. Let 772 resolve (39% (35–44) n=415): stole 582, stoleNothing 1, attackerGone 1, targetGone 186, bothGone 2. Choices: call 378, endReact 815, block 283, play 38.

## Ladder S1 #2: V / Smasher / Saburo (RRG) — 968 games, 63% won, 41020 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1476 | 70% (66–73) n=620 | 1754 → 1338 | 24% | 166 / 598 / 712 | 86% (82–90) n=346 | 74% (68–80) n=214 | 60% (55–65) n=363 |
| Animals Wrecker | attacked | 1175 | 75% (71–79) n=522 | 1124 → 1061 | 6% | 0 / 320 / 855 | 96% (92–97) n=269 | 83% (75–89) n=96 | 68% (63–73) n=370 |
| Pepe Najarro: Working Doubles | played | 884 | 67% (63–70) n=666 | 1677 → 880 | 48% | 536 / 190 / 158 | 72% (67–76) n=330 | 67% (61–72) n=301 | 55% (46–63) n=132 |
| Synapse Burnout | sold | 879 | 62% (58–65) n=652 | 1371 → 879 | 36% | 436 / 235 / 208 | 67% (62–72) n=299 | 59% (52–65) n=239 | 52% (45–58) n=211 |
| Animals Wrecker | played | 864 | 68% (64–71) n=652 | 1227 → 864 | 30% | 0 / 622 / 242 | 80% (75–85) n=276 | 69% (61–76) n=135 | 56% (51–61) n=328 |
| V: Streetkid | attacked | 850 | 49% (44–53) n=514 | 1001 → 850 | 15% | 123 / 310 / 417 | 67% (61–72) n=286 | 53% (43–63) n=89 | 32% (26–38) n=225 |
| Yorinobu Arasaka: Steel Dragon | played | 791 | 67% (63–71) n=620 | 1146 → 791 | 31% | 0 / 295 / 496 | 82% (76–86) n=236 | 80% (70–87) n=84 | 55% (50–60) n=364 |
| V: Streetkid | called | 764 | 61% (58–65) n=764 | 764 → 764 | 0% | 365 / 220 / 179 | 69% (65–73) n=471 | 45% (37–53) n=147 | 51% (43–59) n=146 |
| Adam Smasher: Ender of Legends | called | 752 | 62% (59–65) n=752 | 752 → 752 | 0% | 330 / 229 / 193 | 72% (68–76) n=494 | 49% (40–57) n=138 | 38% (29–46) n=120 |
| Saburo Arasaka: Stubborn Patriarch | called | 746 | 65% (61–68) n=746 | 746 → 746 | 0% | 317 / 233 / 196 | 76% (72–79) n=488 | 48% (39–56) n=132 | 40% (32–48) n=126 |
| Yorinobu Arasaka: Steel Dragon | attacked | 698 | 77% (72–80) n=436 | 706 → 651 | 8% | 0 / 0 / 698 | 94% (90–96) n=233 | 88% (80–93) n=92 | 62% (56–68) n=232 |
| Peace Offering | sold | 692 | 63% (59–67) n=557 | 1850 → 692 | 63% | 206 / 303 / 183 | 69% (63–75) n=248 | 63% (55–70) n=146 | 55% (49–62) n=231 |
| Mantis Blades | sold | 654 | 59% (55–63) n=541 | 1022 → 654 | 36% | 408 / 113 / 133 | 69% (63–75) n=253 | 55% (49–62) n=213 | 44% (35–52) n=133 |
| Industrial Assembly | sold | 633 | 64% (60–68) n=504 | 1695 → 633 | 63% | 155 / 271 / 207 | 74% (67–80) n=182 | 63% (55–70) n=154 | 55% (48–61) n=237 |
| Detonate | sold | 606 | 65% (60–69) n=503 | 985 → 606 | 38% | 288 / 180 / 138 | 72% (66–78) n=229 | 61% (53–68) n=146 | 59% (51–66) n=168 |

(33 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1717 turns), Adam Smasher: Ender of Legends (Legend play, legal in 485 turns), Synapse Burnout (played, legal in 1423 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22783 | 9% | 0 / 2085 / 6097 / 8544 / 5916 / 141 |
| gig/steal | 5604 | 32% | 356 / 838 / 2456 / 1925 / 29 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2016 | 64% | 0 / 1345 / 653 / 18 / 0 / 0 |
| unit/defeat | 1302 | 65% | 441 / 444 / 398 / 19 / 0 / 0 |
| mulligan | 968 | 47% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 918 | 61% | 283 / 288 / 286 / 60 / 1 / 0 |
| unit/equip | 714 | 85% | 129 / 190 / 362 / 33 / 0 / 0 |
| card/playFree | 665 | 82% | 0 / 358 / 306 / 1 / 0 / 0 |
| gigValue/adjust | 417 | 9% | 0 / 25 / 135 / 43 / 99 / 115 |
| unit/spend | 355 | 69% | 164 / 133 / 58 / 0 / 0 / 0 |
| unit/ready | 322 | 95% | 0 / 278 / 44 / 0 / 0 / 0 |
| gigValue/setGig | 280 | 13% | 0 / 0 / 19 / 38 / 58 / 165 |
| gig/swapGive | 278 | 32% | 0 / 13 / 219 / 44 / 2 / 0 |
| gig/swapTake | 217 | 57% | 47 / 75 / 59 / 35 / 1 / 0 |
| unit/sacrifice | 124 | 81% | 80 / 22 / 22 / 0 / 0 / 0 |
| unit/pump | 68 | 81% | 36 / 19 / 13 / 0 / 0 / 0 |
| card/discard | 59 | 46% | 12 / 17 / 27 / 3 / 0 / 0 |
| card/defeat | 39 | 97% | 35 / 4 / 0 / 0 / 0 / 0 |
| yesno/draw | 11 | 100% | 0 / 11 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 4 | 25% | 0 / 4 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 4 | 0% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 1827 attacks. Reacted to 650 (deck won 59% (54–63) n=487): stole 295, stoleNothing 4, attackerGone 49, targetGone 236, bothGone 63, noneGone 3. Let 1177 resolve (62% (58–66) n=518): stole 895, stoleNothing 7, attackerGone 9, targetGone 217, bothGone 49. Choices: block 237, call 401, endReact 1296, play 82.

## Ladder S1 #3: Smasher / Dexter / Saburo (RRG) — 968 games, 60% won, 41137 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1446 | 64% (60–68) n=574 | 1700 → 1316 | 23% | 127 / 630 / 689 | 83% (78–87) n=283 | 58% (51–65) n=191 | 60% (55–64) n=392 |
| Animals Wrecker | attacked | 1196 | 71% (67–75) n=521 | 1144 → 1070 | 6% | 0 / 368 / 828 | 89% (85–92) n=258 | 78% (69–85) n=96 | 67% (62–71) n=368 |
| Dexter DeShawn: Off the Grid | ability | 961 | 56% (52–60) n=643 | 3139 → 961 | 69% | 20 / 190 / 751 | 78% (74–82) n=395 | 28% (21–38) n=109 | 28% (23–33) n=278 |
| 6th Street Recruits | attacked | 876 | 65% (61–70) n=416 | 1088 → 831 | 24% | 88 / 362 / 426 | 83% (77–88) n=196 | 60% (51–68) n=129 | 61% (55–67) n=254 |
| Pepe Najarro: Working Doubles | played | 851 | 60% (57–64) n=646 | 1451 → 842 | 42% | 533 / 148 / 170 | 71% (66–76) n=328 | 48% (42–54) n=277 | 48% (40–56) n=152 |
| Animals Wrecker | played | 848 | 65% (61–68) n=639 | 1099 → 848 | 23% | 0 / 607 / 241 | 78% (72–83) n=243 | 54% (46–62) n=133 | 61% (55–65) n=352 |
| Yorinobu Arasaka: Steel Dragon | played | 802 | 65% (61–69) n=626 | 1032 → 802 | 22% | 0 / 413 / 389 | 79% (73–84) n=203 | 64% (53–73) n=88 | 60% (55–64) n=394 |
| Saburo Arasaka: Stubborn Patriarch | called | 779 | 61% (58–64) n=779 | 779 → 779 | 0% | 401 / 213 / 165 | 72% (68–76) n=497 | 45% (37–54) n=128 | 40% (32–47) n=154 |
| Yorinobu Arasaka: Steel Dragon | attacked | 765 | 78% (74–81) n=448 | 761 → 718 | 6% | 0 / 0 / 765 | 97% (93–98) n=237 | 86% (77–92) n=73 | 67% (61–72) n=278 |
| Adam Smasher: Ender of Legends | called | 764 | 60% (57–64) n=764 | 764 → 764 | 0% | 383 / 183 / 198 | 72% (68–75) n=494 | 41% (33–50) n=126 | 38% (30–46) n=144 |
| Dexter DeShawn: Off the Grid | called | 757 | 62% (58–65) n=757 | 757 → 757 | 0% | 380 / 213 / 164 | 71% (67–75) n=497 | 39% (29–49) n=93 | 45% (38–52) n=167 |
| Peace Offering | sold | 724 | 62% (58–66) n=570 | 1590 → 724 | 54% | 272 / 274 / 178 | 75% (69–80) n=245 | 51% (43–59) n=155 | 57% (51–63) n=254 |
| Mantis Blades | sold | 683 | 59% (55–63) n=570 | 958 → 683 | 29% | 407 / 124 / 152 | 73% (67–78) n=256 | 46% (40–53) n=220 | 50% (42–58) n=162 |
| Satori: Sword of Saburo | sold | 659 | 62% (57–66) n=531 | 1771 → 659 | 63% | 214 / 229 / 216 | 74% (68–80) n=197 | 60% (52–67) n=159 | 51% (45–58) n=247 |
| Memory Relapse | sold | 614 | 60% (56–64) n=511 | 2083 → 614 | 71% | 106 / 296 / 212 | 72% (65–79) n=151 | 55% (46–63) n=127 | 58% (52–64) n=278 |

(34 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22905 | 9% | 0 / 2113 / 6589 / 9581 / 4543 / 79 |
| gig/steal | 5576 | 30% | 223 / 747 / 2556 / 2037 / 13 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 1773 | 62% | 0 / 1210 / 547 / 16 / 0 / 0 |
| gigValue/adjust | 1170 | 11% | 0 / 0 / 15 / 96 / 729 / 330 |
| unit/defeat | 1114 | 66% | 385 / 355 / 365 / 9 / 0 / 0 |
| mulligan | 968 | 19% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 899 | 62% | 0 / 899 / 0 / 0 / 0 / 0 |
| card/playFree | 730 | 67% | 0 / 303 / 423 / 4 / 0 / 0 |
| unit/equip | 615 | 86% | 105 / 169 / 289 / 52 / 0 / 0 |
| unit/pump | 583 | 67% | 267 / 190 / 126 / 0 / 0 / 0 |
| unit/spend | 281 | 70% | 153 / 89 / 39 / 0 / 0 / 0 |
| gigValue/setGig | 188 | 11% | 0 / 0 / 5 / 28 / 54 / 101 |
| unit/ready | 168 | 100% | 0 / 168 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 93 | 83% | 63 / 19 / 11 / 0 / 0 / 0 |
| card/search | 88 | 55% | 0 / 32 / 49 / 7 / 0 / 0 |
| card/discard | 54 | 54% | 15 / 19 / 19 / 1 / 0 / 0 |
| card/defeat | 40 | 90% | 32 / 5 / 3 / 0 / 0 / 0 |
| yesno/draw | 11 | 100% | 0 / 11 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 40% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 4 | 0% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 1629 attacks. Reacted to 616 (deck won 52% (48–57) n=460): stole 306, attackerGone 63, targetGone 212, bothGone 35. Let 1013 resolve (60% (55–64) n=467): stole 771, stoleNothing 6, attackerGone 4, targetGone 179, bothGone 53. Choices: call 409, endReact 1106, block 204, play 54.

## Ladder S1 #4: V / Padre / Jackie (RGG) — 968 games, 61% won, 43947 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| MaxTac AV | attacked | 1461 | 71% (67–75) n=522 | 1433 → 1320 | 8% | 0 / 661 / 800 | 84% (80–88) n=337 | 80% (74–86) n=163 | 60% (54–66) n=272 |
| Jackie Welles: Mama's Favorite | attacked | 1197 | 57% (53–61) n=638 | 1300 → 1197 | 8% | 0 / 437 / 760 | 73% (69–78) n=380 | 61% (53–69) n=137 | 45% (40–51) n=305 |
| MaxTac Squadron | attacked | 1006 | 65% (61–69) n=503 | 1223 → 918 | 25% | 124 / 379 / 503 | 82% (76–86) n=249 | 65% (59–71) n=216 | 56% (50–62) n=247 |
| Padre: Man of the Cross | ability | 935 | 51% (47–55) n=570 | 2867 → 935 | 67% | 13 / 139 / 783 | 71% (66–75) n=373 | 20% (14–29) n=122 | 13% (10–18) n=232 |
| Memory Relapse | sold | 927 | 60% (57–64) n=673 | 2620 → 927 | 65% | 139 / 361 / 427 | 70% (65–74) n=348 | 58% (51–65) n=187 | 48% (42–54) n=256 |
| Peace Offering | sold | 924 | 60% (56–63) n=673 | 1818 → 924 | 49% | 338 / 365 / 221 | 71% (66–75) n=346 | 56% (49–62) n=211 | 48% (42–54) n=245 |
| V: Streetkid | attacked | 921 | 57% (53–61) n=543 | 1092 → 921 | 16% | 102 / 254 / 565 | 70% (65–75) n=339 | 67% (59–75) n=125 | 39% (32–45) n=207 |
| MaxTac Squadron | played | 880 | 62% (58–65) n=655 | 1700 → 846 | 50% | 418 / 229 / 233 | 72% (67–77) n=301 | 54% (48–60) n=295 | 50% (42–58) n=146 |
| Sandevistan | sold | 870 | 60% (56–63) n=650 | 1177 → 870 | 26% | 499 / 208 / 163 | 67% (62–71) n=349 | 55% (49–60) n=262 | 46% (38–54) n=147 |
| MaxTac AV | played | 863 | 64% (60–68) n=638 | 1398 → 862 | 38% | 405 / 224 / 234 | 79% (75–83) n=350 | 58% (51–64) n=233 | 39% (32–46) n=172 |
| Meredith Stout: Stone Cold Corpo | played | 834 | 60% (56–63) n=650 | 2343 → 818 | 65% | 246 / 204 / 384 | 71% (65–76) n=296 | 54% (48–61) n=227 | 46% (39–52) n=219 |
| Johnny Silverhand: Never Stop Fighting | attacked | 754 | 77% (72–82) n=284 | 520 → 485 | 7% | 0 / 156 / 598 | 93% (88–96) n=181 | 83% (72–90) n=69 | 60% (51–68) n=126 |
| Jackie Welles: Mama's Favorite | called | 718 | 60% (57–64) n=718 | 718 → 718 | 0% | 293 / 277 / 148 | 69% (65–73) n=455 | 47% (39–55) n=148 | 43% (34–52) n=115 |
| V: Streetkid | called | 712 | 60% (56–64) n=712 | 712 → 712 | 0% | 307 / 232 / 173 | 67% (63–72) n=452 | 51% (44–59) n=156 | 41% (32–51) n=104 |
| Padre: Man of the Cross | called | 662 | 63% (59–66) n=662 | 662 → 662 | 0% | 288 / 230 / 144 | 73% (69–77) n=409 | 53% (45–60) n=150 | 36% (27–46) n=103 |

(35 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1716 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23696 | 7% | 0 / 2372 / 6170 / 8645 / 6366 / 143 |
| gig/steal | 4635 | 34% | 334 / 811 / 2291 / 1189 / 10 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2747 | 61% | 0 / 1766 / 965 / 16 / 0 / 0 |
| gigValue/setGig | 1077 | 6% | 0 / 1 / 12 / 63 / 274 / 727 |
| mulligan | 968 | 23% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/equip | 899 | 81% | 244 / 290 / 329 / 36 / 0 / 0 |
| mode/mode | 879 | 54% | 0 / 879 / 0 / 0 / 0 / 0 |
| unit/ready | 875 | 52% | 374 / 361 / 140 / 0 / 0 / 0 |
| gig/swapGive | 860 | 32% | 0 / 20 / 657 / 181 / 2 / 0 |
| unit/defeat | 769 | 59% | 278 / 239 / 245 / 7 / 0 / 0 |
| gig/swapTake | 717 | 51% | 152 / 205 / 227 / 132 / 1 / 0 |
| unit/spend | 599 | 71% | 305 / 195 / 98 / 1 / 0 / 0 |
| yesno/replaceDefeat | 498 | 11% | 0 / 498 / 0 / 0 / 0 / 0 |
| card/search | 488 | 86% | 354 / 56 / 44 / 34 / 0 / 0 |
| gigValue/adjust | 142 | 5% | 0 / 0 / 0 / 3 / 56 / 83 |
| card/discard | 114 | 47% | 20 / 28 / 60 / 6 / 0 / 0 |
| unit/sacrifice | 97 | 80% | 56 / 26 / 15 / 0 / 0 / 0 |
| yesno/draw | 8 | 100% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 4 | 50% | 0 / 4 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 2419 attacks. Reacted to 910 (deck won 56% (52–60) n=646): fizzled 14, stole 324, stoleNothing 1, attackerGone 27, targetGone 489, bothGone 53, noneGone 2. Let 1509 resolve (61% (57–64) n=655): stole 1059, stoleNothing 17, attackerGone 28, targetGone 371, bothGone 34. Choices: call 566, endReact 1683, block 481, ability 17.

## Ladder S1 #5: V / Smasher / Dum Dum (RRY) — 968 games, 60% won, 41409 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1668 | 66% (62–69) n=685 | 1977 → 1500 | 24% | 165 / 537 / 966 | 82% (78–85) n=387 | 71% (65–77) n=251 | 56% (52–61) n=415 |
| Animals Wrecker | attacked | 1165 | 68% (64–72) n=522 | 1133 → 1064 | 6% | 0 / 304 / 861 | 88% (84–92) n=239 | 85% (77–90) n=125 | 62% (57–67) n=370 |
| Rockn' Rockerboy | attacked | 1129 | 66% (62–70) n=503 | 1227 → 1056 | 14% | 0 / 579 / 550 | 83% (79–87) n=288 | 70% (61–77) n=122 | 59% (53–65) n=285 |
| All is Lost | sold | 942 | 60% (56–64) n=676 | 1179 → 942 | 20% | 468 / 212 / 262 | 70% (65–75) n=321 | 58% (52–64) n=270 | 47% (41–54) n=214 |
| Animals Wrecker | played | 850 | 62% (58–66) n=653 | 1312 → 850 | 35% | 0 / 588 / 262 | 73% (68–78) n=280 | 63% (54–72) n=104 | 55% (50–60) n=357 |
| Yorinobu Arasaka: Steel Dragon | played | 843 | 61% (57–65) n=673 | 1150 → 843 | 27% | 0 / 357 / 486 | 81% (75–85) n=233 | 67% (55–76) n=72 | 50% (45–54) n=414 |
| 6th Street Recruits | played | 819 | 64% (60–67) n=639 | 1826 → 804 | 56% | 447 / 216 / 156 | 67% (62–72) n=307 | 63% (57–68) n=286 | 54% (45–62) n=130 |
| Yorinobu Arasaka: Steel Dragon | attacked | 819 | 71% (66–75) n=481 | 838 → 756 | 10% | 0 / 0 / 819 | 93% (89–95) n=269 | 79% (70–86) n=95 | 54% (48–60) n=257 |
| Industrial Assembly | sold | 816 | 58% (54–62) n=621 | 1619 → 816 | 50% | 271 / 310 / 235 | 66% (60–71) n=260 | 58% (51–65) n=183 | 50% (44–56) n=272 |
| Augmented Negotiators | played | 815 | 59% (55–63) n=627 | 2414 → 775 | 68% | 274 / 231 / 310 | 72% (67–77) n=273 | 49% (43–56) n=255 | 48% (41–55) n=183 |
| V: Streetkid | attacked | 814 | 51% (47–56) n=501 | 966 → 814 | 16% | 104 / 253 / 457 | 66% (60–71) n=286 | 53% (43–63) n=93 | 41% (35–48) n=228 |
| Zetatech Faceplate | sold | 803 | 58% (54–62) n=603 | 1940 → 803 | 59% | 222 / 330 / 251 | 67% (62–73) n=258 | 52% (44–60) n=159 | 51% (45–57) n=284 |
| Rockn' Rockerboy | played | 778 | 64% (60–68) n=593 | 1626 → 778 | 52% | 393 / 185 / 200 | 76% (71–81) n=319 | 56% (49–62) n=216 | 48% (40–56) n=152 |
| Mantis Blades | sold | 769 | 59% (55–63) n=614 | 1101 → 769 | 30% | 442 / 153 / 174 | 71% (66–76) n=296 | 55% (48–61) n=207 | 46% (39–53) n=188 |
| V: Streetkid | called | 684 | 58% (54–62) n=684 | 684 → 684 | 0% | 333 / 174 / 177 | 69% (65–73) n=433 | 40% (32–48) n=126 | 38% (30–47) n=125 |

(27 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1686 turns), Appetite for Destruction (played, legal in 600 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23581 | 8% | 0 / 2003 / 5982 / 8598 / 6685 / 313 |
| gig/steal | 5557 | 31% | 404 / 875 / 2369 / 1883 / 26 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2372 | 62% | 0 / 1451 / 920 / 1 / 0 / 0 |
| unit/defeat | 1333 | 66% | 400 / 414 / 471 / 48 / 0 / 0 |
| gigValue/adjust | 1031 | 8% | 0 / 16 / 140 / 78 / 312 / 485 |
| mulligan | 968 | 38% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/playFree | 792 | 76% | 0 / 303 / 481 / 8 / 0 / 0 |
| unit/equip | 737 | 84% | 223 / 194 / 289 / 31 / 0 / 0 |
| card/search | 715 | 78% | 389 / 241 / 84 / 1 / 0 / 0 |
| unit/pump | 165 | 52% | 52 / 48 / 61 / 4 / 0 / 0 |
| unit/sacrifice | 92 | 88% | 64 / 19 / 8 / 1 / 0 / 0 |
| card/defeatGear | 84 | 92% | 0 / 57 / 27 / 0 / 0 / 0 |
| card/discard | 81 | 47% | 13 / 25 / 39 / 4 / 0 / 0 |
| yesno/draw | 19 | 100% | 0 / 19 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 25% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2181 attacks. Reacted to 824 (deck won 55% (51–59) n=577): stole 310, attackerGone 2, targetGone 491, bothGone 21. Let 1357 resolve (61% (58–65) n=592): stole 942, stoleNothing 4, attackerGone 9, targetGone 305, bothGone 97. Choices: endReact 1471, block 429, call 469, ability 3.

## Ladder S1 #6: Dexter / V / Reyes (RRY) — 968 games, 56% won, 47819 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1528 | 61% (57–64) n=598 | 1768 → 1369 | 23% | 154 / 606 / 768 | 78% (73–82) n=310 | 66% (59–72) n=223 | 52% (47–57) n=382 |
| Animals Wrecker | attacked | 1314 | 67% (63–71) n=547 | 1235 → 1166 | 6% | 0 / 329 / 985 | 87% (82–91) n=263 | 83% (76–89) n=132 | 59% (54–64) n=388 |
| V: Streetkid | attacked | 1027 | 51% (47–55) n=647 | 1277 → 1027 | 20% | 131 / 303 / 593 | 64% (59–68) n=360 | 56% (47–65) n=116 | 39% (33–44) n=288 |
| Animals Wrecker | played | 983 | 59% (56–63) n=703 | 1377 → 983 | 29% | 0 / 653 / 330 | 74% (68–78) n=303 | 61% (54–68) n=168 | 47% (42–52) n=352 |
| Meredith Stout: Stone Cold Corpo | attacked | 910 | 57% (52–61) n=494 | 1678 → 854 | 49% | 76 / 277 / 557 | 78% (73–83) n=272 | 52% (44–59) n=160 | 34% (28–41) n=227 |
| 6th Street Recruits | played | 897 | 59% (55–63) n=657 | 1595 → 889 | 44% | 494 / 182 / 221 | 68% (63–73) n=336 | 57% (52–63) n=287 | 30% (23–38) n=147 |
| Dexter DeShawn: Off the Grid | ability | 894 | 51% (47–55) n=592 | 3164 → 894 | 72% | 37 / 112 / 745 | 73% (68–77) n=382 | 31% (23–40) n=107 | 16% (12–21) n=240 |
| Yorinobu Arasaka: Steel Dragon | played | 888 | 59% (55–62) n=667 | 1160 → 888 | 23% | 0 / 305 / 583 | 77% (72–82) n=261 | 73% (63–81) n=89 | 46% (41–51) n=404 |
| Augmented Negotiators | played | 851 | 54% (50–58) n=624 | 2427 → 809 | 67% | 245 / 239 / 367 | 68% (62–73) n=289 | 48% (42–55) n=222 | 41% (34–47) n=227 |
| Muamar Reyes: El Capitán | ability | 838 | 51% (47–55) n=549 | 3035 → 838 | 72% | 24 / 131 / 683 | 74% (69–78) n=348 | 25% (18–34) n=123 | 18% (14–24) n=219 |
| Zetatech Faceplate | sold | 827 | 56% (52–60) n=617 | 1867 → 827 | 56% | 242 / 290 / 295 | 66% (61–72) n=276 | 57% (49–64) n=176 | 45% (39–51) n=266 |
| Yorinobu Arasaka: Steel Dragon | attacked | 788 | 66% (61–70) n=474 | 807 → 728 | 10% | 0 / 0 / 788 | 94% (90–96) n=226 | 79% (70–86) n=92 | 47% (41–53) n=270 |
| Meredith Stout: Stone Cold Corpo | played | 770 | 55% (51–59) n=605 | 1990 → 760 | 62% | 335 / 192 / 243 | 67% (62–73) n=258 | 49% (43–56) n=253 | 42% (35–49) n=179 |
| Industrial Assembly | sold | 742 | 54% (50–58) n=575 | 1553 → 742 | 52% | 250 / 291 / 201 | 63% (57–69) n=241 | 49% (42–56) n=190 | 46% (39–52) n=226 |
| V: Streetkid | called | 720 | 56% (53–60) n=720 | 720 → 720 | 0% | 346 / 180 / 194 | 62% (58–66) n=462 | 38% (30–46) n=142 | 56% (47–65) n=116 |

(27 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1608 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 25307 | 9% | 0 / 2039 / 6100 / 9124 / 7705 / 339 |
| gig/steal | 5079 | 29% | 324 / 772 / 2121 / 1838 / 24 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3379 | 63% | 0 / 2162 / 1196 / 21 / 0 / 0 |
| gigValue/adjust | 2607 | 8% | 0 / 14 / 163 / 196 / 1545 / 689 |
| unit/defeat | 1053 | 70% | 396 / 300 / 285 / 71 / 1 / 0 |
| mulligan | 968 | 20% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 904 | 66% | 379 / 243 / 200 / 81 / 1 / 0 |
| mode/mode | 880 | 63% | 0 / 880 / 0 / 0 / 0 / 0 |
| mode/muamarCall | 878 | 70% | 0 / 878 / 0 / 0 / 0 / 0 |
| card/playFree | 858 | 62% | 0 / 191 / 612 / 55 / 0 / 0 |
| unit/equip | 686 | 88% | 194 / 200 / 243 / 49 / 0 / 0 |
| unit/protect | 583 | 60% | 217 / 212 / 146 / 8 / 0 / 0 |
| unit/pump | 535 | 60% | 193 / 174 / 159 / 9 / 0 / 0 |
| unit/sacrifice | 97 | 85% | 63 / 15 / 19 / 0 / 0 / 0 |
| card/discard | 66 | 47% | 12 / 17 / 34 / 3 / 0 / 0 |
| card/defeat | 37 | 95% | 30 / 7 / 0 / 0 / 0 / 0 |
| yesno/draw | 25 | 100% | 0 / 25 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 2 | 50% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2961 attacks. Reacted to 1046 (deck won 51% (47–55) n=668): stole 320, attackerGone 41, targetGone 554, bothGone 46, noneGone 85. Let 1915 resolve (54% (51–58) n=699): stole 1407, stoleNothing 18, attackerGone 26, targetGone 397, bothGone 67. Choices: call 541, endReact 2136, block 687, play 15.

## Ladder S1 #7: Dexter / V / Padre (RRG) — 968 games, 56% won, 49125 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1638 | 58% (54–61) n=670 | 1908 → 1443 | 24% | 135 / 524 / 979 | 76% (71–80) n=345 | 61% (55–67) n=231 | 51% (46–55) n=451 |
| Pepe Najarro: Working Doubles | attacked | 1525 | 58% (54–62) n=660 | 1855 → 1372 | 26% | 117 / 493 / 915 | 74% (69–78) n=349 | 60% (53–66) n=217 | 51% (46–56) n=426 |
| Animals Wrecker | attacked | 1203 | 67% (63–71) n=522 | 1177 → 1105 | 6% | 0 / 314 / 889 | 88% (84–92) n=225 | 87% (79–92) n=120 | 59% (54–64) n=389 |
| V: Streetkid | attacked | 1059 | 52% (48–56) n=650 | 1239 → 1059 | 15% | 120 / 275 / 664 | 66% (61–70) n=396 | 50% (42–59) n=119 | 36% (31–42) n=274 |
| Yorinobu Arasaka: Steel Dragon | played | 966 | 58% (55–62) n=688 | 1186 → 966 | 19% | 0 / 387 / 579 | 71% (66–77) n=259 | 63% (52–72) n=88 | 51% (47–56) n=458 |
| Peace Offering | sold | 952 | 57% (53–60) n=673 | 1570 → 952 | 39% | 439 / 294 / 219 | 62% (56–67) n=344 | 51% (44–58) n=211 | 49% (43–55) n=273 |
| Yorinobu Arasaka: Steel Dragon | attacked | 936 | 65% (61–69) n=520 | 943 → 849 | 10% | 0 / 0 / 936 | 85% (80–89) n=275 | 83% (75–89) n=102 | 51% (46–57) n=303 |
| Animals Wrecker | played | 924 | 60% (56–63) n=689 | 1365 → 924 | 32% | 0 / 569 / 355 | 73% (67–78) n=254 | 57% (49–65) n=154 | 51% (46–56) n=392 |
| Dexter DeShawn: Off the Grid | ability | 889 | 51% (47–55) n=615 | 3240 → 889 | 73% | 24 / 122 / 743 | 75% (71–79) n=377 | 29% (22–38) n=113 | 15% (11–20) n=245 |
| 6th Street Recruits | played | 867 | 56% (52–60) n=646 | 1700 → 860 | 49% | 451 / 205 / 211 | 66% (60–71) n=305 | 53% (48–59) n=273 | 44% (37–51) n=189 |
| Memory Relapse | sold | 847 | 55% (51–59) n=644 | 2369 → 847 | 64% | 190 / 344 / 313 | 65% (59–70) n=261 | 54% (46–61) n=169 | 48% (42–53) n=301 |
| Pepe Najarro: Working Doubles | played | 826 | 56% (52–60) n=623 | 1705 → 821 | 52% | 422 / 181 / 223 | 64% (58–69) n=316 | 52% (46–58) n=250 | 41% (34–48) n=167 |
| Padre: Man of the Cross | ability | 817 | 47% (43–52) n=555 | 3166 → 817 | 74% | 11 / 120 / 686 | 69% (64–74) n=325 | 27% (19–36) n=108 | 17% (13–22) n=243 |
| Industrial Assembly | sold | 813 | 56% (52–59) n=610 | 1423 → 813 | 43% | 269 / 294 / 250 | 62% (56–68) n=224 | 54% (47–61) n=202 | 50% (45–56) n=286 |
| Satori: Sword of Saburo | sold | 792 | 54% (50–58) n=612 | 1530 → 792 | 48% | 333 / 252 / 207 | 58% (52–64) n=276 | 54% (47–60) n=210 | 42% (36–49) n=226 |

(24 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1952 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 27064 | 8% | 0 / 1982 / 6572 / 9016 / 8870 / 624 |
| gig/steal | 6213 | 28% | 340 / 830 / 2699 / 2307 / 37 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| mode/mode | 1811 | 61% | 0 / 1811 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 1610 | 9% | 0 / 22 / 146 / 70 / 718 / 654 |
| react | 1082 | 43% | 0 / 581 / 501 / 0 / 0 / 0 |
| unit/defeat | 1028 | 70% | 414 / 273 / 273 / 66 / 2 / 0 |
| mulligan | 968 | 17% | 0 / 968 / 0 / 0 / 0 / 0 |
| gigValue/setGig | 939 | 8% | 0 / 4 / 12 / 70 / 211 / 642 |
| card/playFree | 932 | 64% | 0 / 205 / 646 / 81 / 0 / 0 |
| card/search | 784 | 69% | 300 / 288 / 195 / 1 / 0 / 0 |
| unit/spend | 728 | 79% | 443 / 176 / 109 / 0 / 0 / 0 |
| unit/pump | 604 | 62% | 205 / 214 / 173 / 12 / 0 / 0 |
| unit/equip | 569 | 83% | 71 / 183 / 222 / 93 / 0 / 0 |
| unit/adrenaline | 537 | 73% | 255 / 182 / 100 / 0 / 0 / 0 |
| unit/ready | 176 | 100% | 0 / 176 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 105 | 80% | 67 / 16 / 20 / 2 / 0 / 0 |
| card/discard | 77 | 56% | 18 / 23 / 29 / 7 / 0 / 0 |
| yesno/draw | 15 | 100% | 0 / 15 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 86% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 4 | 0% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 1082 attacks. Reacted to 618 (deck won 48% (44–52) n=524): stole 453, attackerGone 7, targetGone 131, bothGone 27. Let 464 resolve (51% (45–57) n=252): stole 340, targetGone 117, bothGone 7. Choices: call 618, endReact 464.

## Ladder S1 #8: Smasher / River / Viktor (RYY) — 968 games, 53% won, 45478 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1508 | 57% (53–61) n=589 | 1631 → 1378 | 16% | 175 / 562 / 771 | 74% (69–78) n=352 | 62% (56–69) n=218 | 45% (40–51) n=313 |
| Rockn' Rockerboy | attacked | 1420 | 60% (56–64) n=547 | 1430 → 1312 | 8% | 0 / 622 / 798 | 79% (74–83) n=325 | 63% (55–70) n=148 | 47% (42–53) n=300 |
| Johnny Silverhand: Never Stop Fighting | attacked | 1186 | 68% (63–72) n=469 | 852 → 790 | 7% | 0 / 191 / 995 | 87% (83–91) n=282 | 72% (62–80) n=96 | 55% (48–61) n=227 |
| Mandibular Upgrade | sold | 1043 | 51% (48–55) n=715 | 1186 → 1043 | 12% | 505 / 230 / 308 | 65% (60–70) n=381 | 40% (34–46) n=255 | 36% (30–42) n=230 |
| 6th Street Recruits | played | 1039 | 53% (50–57) n=728 | 1515 → 1028 | 32% | 441 / 365 / 233 | 63% (58–68) n=383 | 49% (43–54) n=297 | 39% (33–46) n=205 |
| Sketchy Ripper | played | 1019 | 52% (49–56) n=714 | 1631 → 965 | 41% | 498 / 274 / 247 | 65% (61–70) n=445 | 35% (29–41) n=221 | 25% (18–33) n=136 |
| Rockn' Rockerboy | played | 916 | 56% (52–60) n=675 | 1202 → 915 | 24% | 372 / 305 / 239 | 73% (68–77) n=355 | 41% (34–47) n=217 | 38% (31–44) n=224 |
| Sketchy Ripper | attacked | 872 | 53% (49–57) n=489 | 1404 → 807 | 43% | 207 / 293 / 372 | 67% (62–72) n=303 | 41% (33–49) n=130 | 35% (28–42) n=183 |
| Zetatech Faceplate | sold | 846 | 55% (51–59) n=633 | 2631 → 846 | 68% | 135 / 342 / 369 | 72% (66–77) n=295 | 54% (46–62) n=152 | 38% (33–44) n=284 |
| Johnny Silverhand: Never Stop Fighting | played | 840 | 57% (53–61) n=649 | 1581 → 840 | 47% | 0 / 466 / 374 | 73% (69–78) n=346 | 51% (42–61) n=105 | 41% (35–46) n=274 |
| Adam Smasher: Ender of Legends | attacked | 832 | 54% (50–58) n=619 | 905 → 832 | 8% | 0 / 0 / 832 | 89% (85–92) n=290 | 65% (56–73) n=106 | 24% (19–29) n=326 |
| Mantis Blades | sold | 741 | 53% (49–57) n=582 | 1344 → 741 | 45% | 406 / 147 / 188 | 67% (61–72) n=291 | 45% (39–52) n=220 | 33% (26–41) n=137 |
| River Ward: Detective on the Hunt | called | 735 | 51% (47–54) n=735 | 764 → 735 | 4% | 255 / 285 / 195 | 64% (60–69) n=463 | 29% (23–37) n=143 | 26% (20–35) n=129 |
| Arasaka Emergency Radioport | sold | 733 | 53% (49–57) n=592 | 1527 → 733 | 52% | 226 / 243 / 264 | 71% (66–76) n=265 | 42% (35–50) n=170 | 37% (31–43) n=230 |
| Viktor Vektor: Sit Down and Relax | called | 729 | 53% (50–57) n=729 | 744 → 729 | 2% | 235 / 313 / 181 | 66% (62–70) n=463 | 31% (23–39) n=131 | 31% (24–39) n=135 |

(31 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24907 | 9% | 0 / 1883 / 6472 / 11069 / 5336 / 147 |
| gig/steal | 4831 | 38% | 548 / 904 / 1956 / 1408 / 15 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| unit/equip | 2718 | 72% | 426 / 538 / 1540 / 214 / 0 / 0 |
| react | 2606 | 62% | 0 / 1588 / 1013 / 5 / 0 / 0 |
| card/search | 2300 | 69% | 0 / 875 / 1412 / 13 / 0 / 0 |
| mulligan | 968 | 25% | 0 / 968 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 911 | 12% | 0 / 0 / 4 / 63 / 405 / 439 |
| unit/defeat | 643 | 44% | 78 / 157 / 393 / 15 / 0 / 0 |
| card/playFree | 571 | 89% | 279 / 211 / 81 / 0 / 0 / 0 |
| card/trash | 514 | 54% | 0 / 514 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 391 | 58% | 149 / 152 / 90 / 0 / 0 / 0 |
| card/discard | 85 | 52% | 23 / 15 / 43 / 4 / 0 / 0 |
| unit/call | 73 | 100% | 0 / 20 / 53 / 0 / 0 / 0 |
| unit/protect | 48 | 67% | 17 / 20 / 11 / 0 / 0 / 0 |
| yesno/call | 17 | 100% | 0 / 17 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 12 | 58% | 0 / 12 / 0 / 0 / 0 / 0 |
| yesno/draw | 8 | 100% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 33% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 2343 attacks. Reacted to 845 (deck won 47% (43–51) n=606): stole 419, attackerGone 5, targetGone 354, bothGone 67. Let 1498 resolve (48% (44–52) n=615): stole 1206, stoleNothing 14, attackerGone 1, targetGone 212, bothGone 65. Choices: endReact 1621, block 279, call 493, ability 166, play 47.

## Ladder S1 #9: River / Reyes / Rogue (YYY) — 968 games, 42% won, 44063 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| MaxTac Suppression Team | attacked | 1247 | 50% (45–54) n=537 | 1408 → 1164 | 17% | 0 / 540 / 707 | 66% (60–71) n=294 | 61% (52–69) n=128 | 39% (34–45) n=320 |
| Rogue Amendiares: Preem Solo | attacked | 1159 | 40% (37–44) n=777 | 1324 → 1159 | 12% | 0 / 344 / 815 | 62% (57–67) n=359 | 53% (44–62) n=115 | 25% (21–30) n=418 |
| Dexter DeShawn: One Last Chance | attacked | 1158 | 45% (41–49) n=540 | 1479 → 1064 | 28% | 158 / 487 / 513 | 59% (53–64) n=289 | 42% (35–49) n=195 | 35% (30–41) n=285 |
| Dexter DeShawn: One Last Chance | played | 1101 | 43% (39–46) n=753 | 1665 → 1044 | 37% | 484 / 308 / 309 | 53% (49–58) n=387 | 37% (32–42) n=334 | 26% (21–33) n=186 |
| Muamar Reyes: El Capitán | ability | 1086 | 38% (34–42) n=674 | 3651 → 1086 | 70% | 79 / 192 / 815 | 57% (52–62) n=382 | 26% (19–33) n=148 | 13% (9–17) n=319 |
| Augmented Negotiators | played | 1054 | 44% (40–47) n=741 | 2260 → 985 | 56% | 265 / 398 / 391 | 57% (52–62) n=362 | 33% (27–39) n=259 | 34% (29–40) n=249 |
| Mandibular Upgrade | sold | 1005 | 41% (37–44) n=703 | 1197 → 1005 | 16% | 523 / 224 / 258 | 52% (46–57) n=326 | 36% (31–42) n=299 | 29% (23–35) n=227 |
| MaxTac Suppression Team | played | 975 | 45% (42–49) n=694 | 1728 → 972 | 44% | 330 / 276 / 369 | 56% (51–61) n=378 | 45% (39–51) n=237 | 27% (22–33) n=233 |
| The Heist | sold | 920 | 43% (39–47) n=655 | 1757 → 920 | 48% | 304 / 356 / 260 | 54% (48–59) n=328 | 37% (31–44) n=208 | 31% (26–37) n=262 |
| Safety Override | sold | 920 | 41% (37–44) n=667 | 1787 → 920 | 49% | 327 / 316 / 277 | 53% (48–59) n=292 | 37% (31–44) n=211 | 29% (24–35) n=294 |
| Rogue Amendiares: Preem Solo | called | 836 | 43% (40–46) n=836 | 836 → 836 | 0% | 465 / 275 / 96 | 50% (46–55) n=470 | 31% (26–37) n=243 | 37% (29–46) n=123 |
| Rogue Amendiares: Preem Solo | Go Solo (self-paid 821) | 821 | 40% (37–43) n=821 | 1412 → 821 | 42% | 0 / 388 / 433 | 58% (53–63) n=337 | 44% (33–55) n=80 | 24% (20–29) n=404 |
| River Ward: Detective on the Hunt | called | 809 | 42% (39–45) n=809 | 809 → 809 | 0% | 440 / 207 / 162 | 52% (48–57) n=482 | 27% (22–33) n=233 | 26% (18–35) n=94 |
| Muamar Reyes: El Capitán | called | 777 | 42% (38–45) n=777 | 777 → 777 | 0% | 465 / 190 / 122 | 50% (45–55) n=450 | 31% (26–38) n=236 | 27% (19–37) n=91 |
| Zetatech Faceplate | sold | 759 | 43% (39–47) n=575 | 2378 → 759 | 68% | 100 / 362 / 297 | 57% (50–63) n=240 | 42% (34–50) n=142 | 31% (25–36) n=272 |

(29 more card uses in the JSON report.)

Legal but never taken: Safety Override (played, legal in 1834 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23796 | 9% | 0 / 1958 / 5972 / 9456 / 6244 / 166 |
| gig/steal | 4364 | 34% | 357 / 789 / 1792 / 1416 / 10 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 3748 | 26% | 0 / 0 / 323 / 671 / 2047 / 707 |
| react | 3000 | 65% | 0 / 1829 / 1162 / 9 / 0 / 0 |
| unit/equip | 1326 | 77% | 24 / 434 / 830 / 38 / 0 / 0 |
| mulligan | 968 | 36% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/muamarCall | 930 | 55% | 0 / 930 / 0 / 0 / 0 / 0 |
| unit/protect | 532 | 63% | 238 / 192 / 101 / 1 / 0 / 0 |
| card/trash | 487 | 54% | 0 / 487 / 0 / 0 / 0 / 0 |
| card/playFree | 414 | 87% | 285 / 85 / 42 / 2 / 0 / 0 |
| unit/sacrifice | 382 | 67% | 166 / 153 / 63 / 0 / 0 / 0 |
| card/search | 93 | 75% | 36 / 38 / 19 / 0 / 0 / 0 |
| card/discard | 78 | 49% | 10 / 23 / 40 / 5 / 0 / 0 |
| yesno/playFree | 44 | 100% | 0 / 44 / 0 / 0 / 0 / 0 |
| yesno/draw | 14 | 100% | 0 / 14 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 12 | 50% | 0 / 12 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 2600 attacks. Reacted to 836 (deck won 40% (36–44) n=600): stole 340, stoleNothing 3, attackerGone 19, targetGone 333, bothGone 97, noneGone 44. Let 1764 resolve (40% (37–44) n=644): stole 1446, stoleNothing 6, attackerGone 3, targetGone 270, bothGone 39. Choices: endReact 1948, block 427, call 383, ability 148, play 94.

## Ladder: Dexter / V / Wakako (RRB) — 968 games, 51% won, 46797 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Psycho Squad | attacked | 1487 | 55% (51–59) n=627 | 1775 → 1325 | 25% | 121 / 513 / 853 | 78% (73–82) n=307 | 60% (53–66) n=220 | 47% (43–52) n=413 |
| 6th Street Recruits | attacked | 1429 | 52% (48–56) n=611 | 1707 → 1299 | 24% | 115 / 453 / 861 | 73% (68–78) n=307 | 52% (45–59) n=191 | 44% (39–49) n=406 |
| Animals Wrecker | attacked | 1227 | 61% (57–65) n=513 | 1175 → 1101 | 6% | 0 / 333 / 894 | 82% (76–86) n=225 | 79% (70–85) n=112 | 55% (50–60) n=392 |
| V: Streetkid | attacked | 1030 | 46% (42–49) n=657 | 1255 → 1030 | 18% | 91 / 253 / 686 | 64% (59–69) n=350 | 49% (39–58) n=109 | 31% (26–36) n=315 |
| Wakako Okada: Peace and Harmony | ability | 935 | 44% (41–48) n=608 | 3067 → 935 | 70% | 40 / 117 / 778 | 68% (63–73) n=359 | 22% (16–30) n=128 | 13% (9–18) n=263 |
| Dexter DeShawn: Off the Grid | ability | 933 | 46% (42–50) n=614 | 3078 → 933 | 70% | 19 / 111 / 803 | 72% (67–76) n=370 | 16% (11–24) n=124 | 14% (10–18) n=259 |
| Yorinobu Arasaka: Steel Dragon | played | 913 | 53% (49–57) n=668 | 1099 → 913 | 17% | 0 / 349 / 564 | 72% (66–77) n=239 | 60% (50–70) n=96 | 44% (39–49) n=421 |
| Nocturne OP55 N1 | sold | 885 | 50% (46–54) n=664 | 1741 → 885 | 49% | 328 / 342 / 215 | 58% (52–63) n=311 | 48% (41–55) n=177 | 41% (36–47) n=279 |
| Animals Wrecker | played | 879 | 56% (52–59) n=655 | 1171 → 879 | 25% | 0 / 582 / 297 | 69% (62–74) n=229 | 60% (52–68) n=143 | 48% (43–53) n=386 |
| Psycho Squad | played | 843 | 53% (49–57) n=637 | 1704 → 829 | 51% | 435 / 187 / 221 | 61% (55–66) n=296 | 53% (47–59) n=269 | 40% (32–47) n=164 |
| 6th Street Recruits | played | 813 | 49% (45–53) n=613 | 1669 → 802 | 52% | 378 / 180 / 255 | 59% (54–65) n=292 | 46% (39–52) n=235 | 35% (28–42) n=186 |
| Yorinobu Arasaka: Steel Dragon | attacked | 806 | 62% (58–66) n=469 | 828 → 746 | 10% | 0 / 0 / 806 | 85% (80–89) n=253 | 75% (64–83) n=83 | 45% (39–51) n=263 |
| Bonnie and Clyde | sold | 740 | 51% (47–55) n=583 | 2323 → 740 | 68% | 144 / 261 / 335 | 62% (55–68) n=220 | 54% (45–62) n=119 | 42% (37–48) n=315 |
| V: Streetkid | called | 730 | 51% (48–55) n=730 | 730 → 730 | 0% | 349 / 147 / 234 | 61% (56–65) n=425 | 37% (29–45) n=139 | 39% (32–47) n=166 |
| V: Streetkid | Go Solo (self-paid 718) | 718 | 46% (42–49) n=718 | 1754 → 718 | 59% | 103 / 154 / 461 | 63% (57–68) n=303 | 35% (26–45) n=91 | 33% (28–38) n=324 |

(33 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 26175 | 7% | 0 / 2072 / 6712 / 9664 / 7362 / 365 |
| gig/steal | 5951 | 27% | 300 / 682 / 2561 / 2382 / 26 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 2287 | 7% | 0 / 4 / 20 / 121 / 1357 / 785 |
| mode/mode | 1892 | 77% | 0 / 1772 / 120 / 0 / 0 / 0 |
| react | 1097 | 50% | 0 / 490 / 607 / 0 / 0 / 0 |
| mulligan | 968 | 17% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 887 | 72% | 381 / 274 / 197 / 35 / 0 / 0 |
| card/playFree | 845 | 74% | 0 / 263 / 540 / 42 / 0 / 0 |
| unit/pump | 745 | 53% | 214 / 255 / 250 / 26 / 0 / 0 |
| unit/weaken | 737 | 76% | 342 / 241 / 152 / 2 / 0 / 0 |
| card/search | 648 | 82% | 394 / 184 / 69 / 1 / 0 / 0 |
| unit/equip | 329 | 77% | 66 / 79 / 146 / 38 / 0 / 0 |
| unit/cantAttack | 127 | 76% | 62 / 34 / 31 / 0 / 0 / 0 |
| unit/sacrifice | 97 | 76% | 62 / 17 / 15 / 3 / 0 / 0 |
| card/discard | 67 | 43% | 16 / 22 / 28 / 1 / 0 / 0 |
| yesno/draw | 34 | 100% | 0 / 34 / 0 / 0 / 0 / 0 |
| unit/call | 33 | 100% | 0 / 14 / 19 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 40% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 1077 attacks. Reacted to 542 (deck won 42% (37–46) n=481): stole 423, stoleNothing 5, attackerGone 6, targetGone 87, bothGone 21. Let 535 resolve (49% (43–55) n=304): stole 417, stoleNothing 1, attackerGone 1, targetGone 108, bothGone 8. Choices: endReact 544, call 521, play 32.

## Ladder: Jackie / Alt / Hanako (BBG) — 968 games, 59% won, 47274 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Psycho Squad | attacked | 1508 | 64% (60–68) n=628 | 1592 → 1355 | 15% | 166 / 577 / 765 | 79% (75–83) n=389 | 61% (55–67) n=239 | 53% (47–58) n=297 |
| Valentino Street Racer | played | 1169 | 59% (56–63) n=780 | 2236 → 1054 | 53% | 224 / 571 / 374 | 71% (66–75) n=449 | 50% (44–57) n=238 | 42% (35–48) n=213 |
| Psycho Squad | played | 1144 | 62% (58–65) n=762 | 1834 → 1118 | 39% | 415 / 376 / 353 | 74% (70–78) n=442 | 54% (49–60) n=300 | 42% (35–49) n=194 |
| Alt Cunningham: Soulkiller Architect | ability | 1112 | 55% (51–59) n=707 | 3315 → 1105 | 67% | 13 / 319 / 780 | 73% (68–76) n=474 | 36% (28–45) n=127 | 21% (17–26) n=291 |
| Valentino Street Racer | attacked | 1094 | 63% (59–67) n=568 | 1340 → 974 | 27% | 71 / 355 / 668 | 79% (75–83) n=347 | 70% (62–76) n=171 | 43% (37–49) n=239 |
| Hanako Arasaka: Daughter of the Emperor | ability | 977 | 53% (49–56) n=646 | 3365 → 977 | 71% | 15 / 317 / 645 | 71% (67–76) n=409 | 29% (22–38) n=119 | 21% (17–26) n=266 |
| Maman Brigitte: Spirit of Death | played | 955 | 63% (60–67) n=701 | 1815 → 947 | 48% | 296 / 284 / 375 | 75% (70–79) n=401 | 56% (50–63) n=204 | 46% (39–53) n=205 |
| Maman Brigitte: Spirit of Death | attacked | 935 | 68% (63–72) n=513 | 1146 → 875 | 24% | 0 / 355 / 580 | 80% (76–84) n=338 | 73% (65–80) n=130 | 46% (39–53) n=187 |
| Floor It | sold | 856 | 57% (53–61) n=641 | 1282 → 856 | 33% | 403 / 173 / 280 | 68% (63–73) n=308 | 52% (46–58) n=267 | 41% (34–48) n=179 |
| Alt Cunningham: Soulkiller Architect | called | 787 | 59% (55–62) n=787 | 787 → 787 | 0% | 341 / 374 / 72 | 66% (62–70) n=558 | 45% (37–53) n=138 | 38% (29–49) n=91 |
| Jackie Welles: Pour One Out For Me | called | 768 | 61% (58–65) n=768 | 768 → 768 | 0% | 326 / 351 / 91 | 69% (65–73) n=554 | 46% (37–55) n=118 | 36% (28–46) n=96 |
| Hanako Arasaka: Daughter of the Emperor | called | 750 | 61% (57–64) n=750 | 750 → 750 | 0% | 357 / 318 / 75 | 66% (62–70) n=544 | 50% (41–58) n=131 | 40% (30–51) n=75 |
| Placide: Voodoo Sentinel | played | 723 | 61% (57–64) n=608 | 835 → 723 | 13% | 0 / 0 / 723 | 85% (80–88) n=278 | 71% (61–79) n=89 | 36% (31–42) n=295 |
| Pyramid Song | sold | 702 | 58% (54–62) n=570 | 2064 → 702 | 66% | 177 / 277 / 248 | 72% (67–77) n=289 | 56% (48–64) n=143 | 39% (33–46) n=198 |
| Chrome Reverie | sold | 611 | 60% (56–64) n=527 | 999 → 611 | 39% | 312 / 133 / 166 | 72% (66–77) n=289 | 53% (45–60) n=161 | 45% (36–54) n=118 |

(30 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23378 | 7% | 0 / 2110 / 6088 / 9102 / 5842 / 236 |
| gig/steal | 4262 | 32% | 191 / 883 / 2038 / 1140 / 10 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| unit/bottomdeck | 2227 | 75% | 1323 / 511 / 390 / 3 / 0 / 0 |
| gigValue/adjust | 2148 | 25% | 0 / 61 / 590 / 852 / 571 / 74 |
| card/discard | 2128 | 52% | 249 / 798 / 995 / 86 / 0 / 0 |
| gig/swapGive | 1319 | 35% | 18 / 91 / 678 / 529 / 3 / 0 |
| card/search | 1285 | 55% | 0 / 294 / 991 / 0 / 0 / 0 |
| gig/swapTake | 1265 | 36% | 101 / 241 / 589 / 329 / 5 / 0 |
| mulligan | 968 | 31% | 0 / 968 / 0 / 0 / 0 / 0 |
| react | 893 | 44% | 0 / 575 / 318 / 0 / 0 / 0 |
| unit/adrenaline | 849 | 61% | 399 / 302 / 148 / 0 / 0 / 0 |
| card/playFromTrash | 694 | 57% | 276 / 197 / 213 / 8 / 0 / 0 |
| yesno/discardFor | 660 | 99% | 0 / 660 / 0 / 0 / 0 / 0 |
| unit/ready | 249 | 100% | 0 / 162 / 87 / 0 / 0 / 0 |
| unit/weaken | 231 | 74% | 95 / 90 / 46 / 0 / 0 / 0 |
| mode/mode | 167 | 87% | 0 / 22 / 145 / 0 / 0 / 0 |
| unit/spend | 134 | 66% | 58 / 49 / 26 / 1 / 0 / 0 |
| unit/cantAttack | 121 | 60% | 44 / 55 / 22 / 0 / 0 / 0 |
| unit/sacrifice | 104 | 84% | 75 / 22 / 7 / 0 / 0 / 0 |
| unit/bottomdeckOwn | 77 | 71% | 46 / 20 / 11 / 0 / 0 / 0 |
| unit/equip | 67 | 84% | 0 / 12 / 44 / 11 / 0 / 0 |
| gigValue/setGig | 60 | 8% | 0 / 1 / 3 / 9 / 9 / 38 |
| card/discardForNothing | 52 | 0% | 0 / 23 / 25 / 4 / 0 / 0 |
| unit/call | 45 | 100% | 0 / 19 / 26 / 0 / 0 / 0 |
| mode/foolOnTheHill | 10 | 60% | 0 / 10 / 0 / 0 / 0 / 0 |
| yesno/draw | 8 | 100% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 873 attacks. Reacted to 486 (deck won 49% (45–54) n=437): stole 359, stoleNothing 3, attackerGone 6, targetGone 102, bothGone 16. Let 387 resolve (47% (40–53) n=230): stole 275, targetGone 107, bothGone 5. Choices: call 440, endReact 395, play 58.

## Ladder: Smasher / River / Viktor (RYY) — 968 games, 37% won, 40716 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1211 | 40% (36–44) n=559 | 1441 → 1112 | 23% | 123 / 445 / 643 | 62% (55–68) n=213 | 45% (38–52) n=174 | 35% (30–40) n=382 |
| Jackie Welles: Ride or Die Choom | attacked | 949 | 48% (44–53) n=489 | 936 → 888 | 5% | 0 / 218 / 731 | 78% (70–84) n=147 | 76% (67–84) n=102 | 42% (37–47) n=375 |
| 6th Street Recruits | played | 947 | 37% (34–41) n=683 | 1493 → 933 | 38% | 463 / 226 / 258 | 46% (41–52) n=299 | 33% (28–39) n=285 | 31% (25–37) n=251 |
| Dexter DeShawn: One Last Chance | played | 937 | 38% (34–41) n=673 | 1746 → 868 | 50% | 298 / 386 / 253 | 52% (46–58) n=275 | 29% (24–35) n=235 | 31% (26–37) n=274 |
| Jackie Welles: Ride or Die Choom | played | 901 | 41% (38–45) n=677 | 1556 → 901 | 42% | 0 / 510 / 391 | 62% (56–68) n=253 | 36% (28–46) n=99 | 31% (27–36) n=414 |
| Dexter DeShawn: One Last Chance | attacked | 891 | 40% (35–44) n=484 | 1207 → 793 | 34% | 39 / 266 / 586 | 64% (57–71) n=163 | 42% (33–52) n=107 | 32% (27–37) n=325 |
| Kerry Eurodyne: The Last Rockerboy | played | 823 | 37% (34–41) n=624 | 2283 → 788 | 65% | 187 / 286 / 350 | 54% (48–61) n=226 | 28% (22–35) n=181 | 27% (22–32) n=300 |
| Gorilla Arms | sold | 812 | 38% (35–42) n=617 | 1574 → 812 | 48% | 331 / 241 / 240 | 49% (43–55) n=283 | 39% (32–46) n=175 | 31% (26–37) n=275 |
| Adam Smasher: Ender of Legends | called | 764 | 38% (34–41) n=764 | 764 → 764 | 0% | 368 / 219 / 177 | 45% (40–49) n=485 | 20% (14–28) n=126 | 30% (23–38) n=153 |
| River Ward: Detective on the Hunt | called | 760 | 40% (36–43) n=760 | 788 → 760 | 4% | 405 / 222 / 133 | 46% (41–50) n=491 | 30% (23–38) n=136 | 26% (20–34) n=133 |
| Zetatech Faceplate | sold | 751 | 37% (33–41) n=623 | 1509 → 751 | 50% | 192 / 333 / 226 | 44% (38–51) n=219 | 37% (30–44) n=164 | 31% (26–36) n=318 |
| Adam Smasher: Ender of Legends | attacked | 747 | 44% (40–48) n=579 | 785 → 747 | 5% | 0 / 0 / 747 | 88% (83–92) n=178 | 70% (60–78) n=93 | 24% (20–29) n=386 |
| Viktor Vektor: Sit Down and Relax | called | 738 | 39% (36–43) n=738 | 757 → 738 | 3% | 390 / 216 / 132 | 47% (42–51) n=470 | 29% (22–37) n=129 | 24% (18–32) n=139 |
| Over the Edge | sold | 715 | 36% (33–41) n=559 | 2720 → 715 | 74% | 69 / 276 / 370 | 47% (40–55) n=152 | 45% (35–54) n=103 | 30% (26–35) n=366 |
| MaxTac Suppression Team | attacked | 681 | 44% (39–49) n=372 | 859 → 654 | 24% | 0 / 275 / 406 | 62% (54–69) n=163 | 61% (50–71) n=79 | 34% (29–41) n=233 |

(33 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23723 | 9% | 0 / 1936 / 6171 / 9523 / 5850 / 243 |
| gig/steal | 4881 | 25% | 160 / 528 / 1791 / 2380 / 22 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 2405 | 14% | 0 / 0 / 144 / 409 / 1306 / 546 |
| react | 2075 | 71% | 0 / 1265 / 810 / 0 / 0 / 0 |
| mulligan | 968 | 14% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 703 | 44% | 52 / 151 / 451 / 49 / 0 / 0 |
| unit/equip | 584 | 69% | 58 / 111 / 333 / 82 / 0 / 0 |
| card/search | 470 | 96% | 5 / 406 / 59 / 0 / 0 / 0 |
| unit/sacrifice | 304 | 56% | 104 / 115 / 82 / 3 / 0 / 0 |
| card/playFree | 235 | 100% | 224 / 11 / 0 / 0 / 0 / 0 |
| card/discard | 182 | 76% | 24 / 91 / 59 / 8 / 0 / 0 |
| card/trash | 171 | 46% | 0 / 171 / 0 / 0 / 0 / 0 |
| unit/call | 57 | 79% | 0 / 31 / 26 / 0 / 0 / 0 |
| unit/protect | 43 | 81% | 7 / 25 / 11 / 0 / 0 / 0 |
| yesno/draw | 34 | 100% | 0 / 34 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 6 | 33% | 0 / 6 / 0 / 0 / 0 / 0 |
| yesno/playFree | 3 | 100% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 1993 attacks. Reacted to 568 (deck won 29% (25–33) n=469): stole 414, stoleNothing 5, attackerGone 3, targetGone 98, bothGone 48. Let 1425 resolve (31% (28–35) n=584): stole 1060, stoleNothing 11, targetGone 323, bothGone 31. Choices: call 457, endReact 1483, ability 93, play 42.

## Ladder: V / Smasher / Padre (RRG) — 968 games, 63% won, 44531 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1241 | 65% (61–69) n=593 | 1537 → 1142 | 26% | 115 / 353 / 773 | 83% (78–86) n=315 | 67% (59–73) n=180 | 54% (48–59) n=343 |
| 6th Street Recruits | attacked | 1211 | 65% (61–69) n=563 | 1484 → 1117 | 25% | 116 / 340 / 755 | 83% (79–87) n=296 | 66% (58–72) n=174 | 54% (48–59) n=327 |
| Animals Wrecker | attacked | 1144 | 72% (68–76) n=504 | 1135 → 1045 | 8% | 0 / 316 / 828 | 89% (85–93) n=235 | 83% (76–89) n=127 | 67% (62–71) n=360 |
| MaxTac AV | attacked | 1037 | 66% (61–70) n=482 | 1157 → 946 | 18% | 0 / 527 / 510 | 78% (73–83) n=283 | 78% (69–85) n=102 | 58% (52–64) n=273 |
| Yorinobu Arasaka: Steel Dragon | attacked | 857 | 71% (67–75) n=498 | 891 → 794 | 11% | 0 / 0 / 857 | 90% (86–93) n=270 | 84% (76–90) n=113 | 55% (49–61) n=256 |
| Bonnie and Clyde | sold | 853 | 62% (59–66) n=638 | 2292 → 853 | 63% | 202 / 326 / 325 | 73% (67–78) n=260 | 61% (53–68) n=164 | 53% (47–58) n=324 |
| Yorinobu Arasaka: Steel Dragon | played | 835 | 66% (62–69) n=650 | 1033 → 835 | 19% | 0 / 356 / 479 | 82% (77–87) n=230 | 70% (60–79) n=88 | 57% (52–61) n=398 |
| Over the Edge | sold | 827 | 63% (59–67) n=646 | 2242 → 827 | 63% | 167 / 328 / 332 | 72% (67–77) n=261 | 59% (51–67) n=155 | 56% (50–61) n=317 |
| Animals Wrecker | played | 813 | 66% (62–70) n=624 | 1223 → 813 | 34% | 0 / 562 / 251 | 74% (68–79) n=225 | 66% (58–74) n=127 | 60% (55–65) n=350 |
| Valentino Street Racer | attacked | 763 | 61% (56–65) n=444 | 1019 → 697 | 32% | 30 / 172 / 561 | 82% (76–86) n=209 | 69% (60–76) n=128 | 41% (35–47) n=226 |
| Pepe Najarro: Working Doubles | played | 753 | 63% (59–66) n=597 | 1844 → 744 | 60% | 333 / 210 / 210 | 74% (68–79) n=238 | 61% (55–67) n=256 | 49% (41–56) n=183 |
| MaxTac AV | played | 742 | 63% (59–66) n=586 | 1355 → 742 | 45% | 379 / 163 / 200 | 74% (69–79) n=301 | 55% (48–61) n=208 | 48% (41–56) n=164 |
| Valentino Street Racer | played | 738 | 60% (56–64) n=574 | 2367 → 689 | 71% | 176 / 240 / 322 | 75% (70–80) n=271 | 50% (42–58) n=166 | 47% (41–54) n=196 |
| 6th Street Recruits | played | 721 | 63% (59–67) n=565 | 1814 → 707 | 61% | 319 / 185 / 217 | 71% (64–76) n=225 | 62% (55–68) n=234 | 52% (45–59) n=175 |
| Padre: Man of the Cross | ability | 718 | 55% (51–60) n=512 | 2912 → 718 | 75% | 13 / 113 / 592 | 77% (72–81) n=309 | 33% (24–44) n=82 | 26% (21–33) n=213 |

(32 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1864 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24611 | 7% | 0 / 2088 / 6297 / 8771 / 7061 / 394 |
| gig/steal | 6198 | 28% | 315 / 790 / 2814 / 2251 / 28 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 1150 | 51% | 0 / 666 / 484 / 0 / 0 / 0 |
| unit/defeat | 1013 | 67% | 291 / 312 / 382 / 27 / 1 / 0 |
| mulligan | 968 | 18% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 859 | 53% | 0 / 859 / 0 / 0 / 0 / 0 |
| card/playFree | 810 | 66% | 0 / 197 / 570 / 43 / 0 / 0 |
| gig/swapGive | 740 | 35% | 0 / 44 / 561 / 133 / 2 / 0 |
| gigValue/setGig | 695 | 8% | 1 / 2 / 9 / 54 / 188 / 441 |
| unit/adrenaline | 645 | 61% | 277 / 226 / 141 / 1 / 0 / 0 |
| gig/swapTake | 612 | 51% | 144 / 181 / 169 / 116 / 2 / 0 |
| card/search | 586 | 89% | 389 / 161 / 36 / 0 / 0 / 0 |
| unit/spend | 525 | 79% | 326 / 140 / 59 / 0 / 0 / 0 |
| unit/ready | 378 | 94% | 0 / 303 / 75 / 0 / 0 / 0 |
| gigValue/adjust | 352 | 2% | 0 / 0 / 0 / 1 / 24 / 327 |
| unit/equip | 205 | 81% | 37 / 63 / 74 / 31 / 0 / 0 |
| unit/sacrifice | 115 | 84% | 73 / 17 / 25 / 0 / 0 / 0 |
| card/discard | 75 | 47% | 20 / 16 / 38 / 1 / 0 / 0 |
| unit/pump | 65 | 72% | 36 / 9 / 20 / 0 / 0 / 0 |
| card/defeat | 24 | 92% | 21 / 2 / 1 / 0 / 0 / 0 |
| yesno/draw | 19 | 100% | 0 / 19 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 10 | 40% | 0 / 10 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 4 | 0% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 1141 attacks. Reacted to 559 (deck won 52% (47–56) n=481): stole 410, attackerGone 1, targetGone 136, bothGone 12. Let 582 resolve (55% (49–60) n=309): stole 381, targetGone 175, bothGone 26. Choices: endReact 588, call 557, play 5.

## Ladder: V / Smasher / Saburo (RRG) — 968 games, 63% won, 41896 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Animals Wrecker | attacked | 1234 | 70% (66–74) n=522 | 1192 → 1118 | 6% | 0 / 339 / 895 | 88% (84–92) n=282 | 81% (73–87) n=116 | 64% (59–69) n=371 |
| 6th Street Recruits | attacked | 1230 | 65% (61–69) n=596 | 1548 → 1127 | 27% | 106 / 389 / 735 | 82% (78–86) n=318 | 64% (57–71) n=170 | 59% (54–64) n=345 |
| Pepe Najarro: Working Doubles | attacked | 1135 | 64% (60–68) n=566 | 1446 → 1054 | 27% | 107 / 343 / 685 | 83% (78–87) n=291 | 64% (57–71) n=174 | 56% (50–61) n=335 |
| Memory Relapse | sold | 939 | 64% (60–67) n=680 | 1678 → 939 | 44% | 334 / 368 / 237 | 68% (63–73) n=304 | 63% (57–69) n=217 | 58% (52–63) n=292 |
| Animals Wrecker | played | 848 | 66% (62–69) n=637 | 1223 → 848 | 31% | 0 / 586 / 262 | 74% (68–79) n=242 | 66% (58–74) n=125 | 59% (54–64) n=369 |
| Bonnie and Clyde | sold | 837 | 62% (58–66) n=621 | 2086 → 837 | 60% | 184 / 342 / 311 | 73% (67–79) n=237 | 63% (56–70) n=172 | 55% (50–60) n=325 |
| Yorinobu Arasaka: Steel Dragon | played | 835 | 68% (65–72) n=635 | 1011 → 835 | 17% | 0 / 336 / 499 | 84% (78–88) n=198 | 75% (65–83) n=89 | 62% (57–66) n=423 |
| Yorinobu Arasaka: Steel Dragon | attacked | 803 | 79% (75–83) n=469 | 798 → 740 | 7% | 0 / 0 / 803 | 94% (91–97) n=236 | 92% (86–96) n=113 | 71% (65–76) n=275 |
| 6th Street Recruits | played | 782 | 62% (58–66) n=585 | 1811 → 763 | 58% | 363 / 175 / 244 | 74% (68–79) n=259 | 60% (53–65) n=242 | 45% (38–53) n=183 |
| Valentino Street Racer | played | 780 | 60% (55–63) n=576 | 2338 → 716 | 69% | 181 / 264 / 335 | 75% (70–80) n=272 | 51% (43–58) n=176 | 45% (38–52) n=197 |
| Adam Smasher: Ender of Legends | called | 759 | 64% (60–67) n=759 | 759 → 759 | 0% | 322 / 203 / 234 | 70% (66–74) n=528 | 56% (47–65) n=116 | 42% (33–51) n=115 |
| V: Streetkid | attacked | 749 | 52% (47–56) n=471 | 909 → 749 | 18% | 105 / 205 / 439 | 65% (59–70) n=284 | 59% (47–69) n=73 | 33% (27–40) n=201 |
| V: Streetkid | called | 740 | 62% (58–65) n=740 | 740 → 740 | 0% | 353 / 197 / 190 | 68% (63–72) n=493 | 56% (47–65) n=119 | 46% (38–55) n=128 |
| Valentino Street Racer | attacked | 740 | 62% (57–66) n=425 | 1046 → 667 | 36% | 38 / 190 / 512 | 82% (76–86) n=213 | 63% (53–72) n=100 | 48% (41–54) n=240 |
| Saburo Arasaka: Stubborn Patriarch | called | 733 | 64% (60–67) n=733 | 733 → 733 | 0% | 302 / 211 / 220 | 70% (66–74) n=501 | 59% (49–68) n=107 | 45% (36–54) n=125 |

(33 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 2024 turns), Adam Smasher: Ender of Legends (Legend play, legal in 448 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23853 | 6% | 0 / 1993 / 6346 / 9119 / 6043 / 352 |
| gig/steal | 6861 | 28% | 391 / 906 / 3036 / 2499 / 29 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 1049 | 58% | 0 / 611 / 438 / 0 / 0 / 0 |
| mulligan | 968 | 17% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 950 | 60% | 262 / 278 / 373 / 37 / 0 / 0 |
| card/playFree | 815 | 63% | 0 / 175 / 562 / 78 / 0 / 0 |
| unit/adrenaline | 693 | 63% | 305 / 239 / 148 / 1 / 0 / 0 |
| card/search | 642 | 87% | 380 / 206 / 56 / 0 / 0 / 0 |
| gig/swapGive | 511 | 36% | 0 / 26 / 388 / 90 / 7 / 0 |
| gig/swapTake | 396 | 50% | 89 / 135 / 107 / 65 / 0 / 0 |
| gigValue/adjust | 346 | 3% | 0 / 0 / 0 / 3 / 24 / 319 |
| unit/ready | 284 | 94% | 0 / 246 / 38 / 0 / 0 / 0 |
| unit/equip | 249 | 82% | 54 / 55 / 108 / 32 / 0 / 0 |
| unit/sacrifice | 116 | 80% | 70 / 22 / 23 / 1 / 0 / 0 |
| unit/spend | 91 | 71% | 39 / 25 / 27 / 0 / 0 / 0 |
| card/discard | 86 | 52% | 26 / 22 / 35 / 3 / 0 / 0 |
| unit/pump | 48 | 77% | 25 / 10 / 11 / 2 / 0 / 0 |
| yesno/draw | 34 | 100% | 0 / 34 / 0 / 0 / 0 / 0 |
| card/defeat | 24 | 100% | 21 / 2 / 1 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 50% | 0 / 8 / 0 / 0 / 0 / 0 |

Reaction windows: 1044 attacks. Reacted to 438 (deck won 56% (51–61) n=397): stole 332, targetGone 90, bothGone 16. Let 606 resolve (54% (49–60) n=312): stole 413, stoleNothing 1, targetGone 175, bothGone 17. Choices: endReact 608, call 437, play 4.

## NC-01 Rockerboy Express (RRY) — 968 games, 49% won, 42109 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Animals Wrecker | attacked | 1284 | 60% (56–64) n=523 | 1186 → 1132 | 5% | 0 / 339 / 945 | 80% (74–84) n=245 | 77% (69–84) n=132 | 52% (47–57) n=370 |
| Rockn' Rockerboy | attacked | 1180 | 54% (50–59) n=501 | 1298 → 1107 | 15% | 0 / 541 / 639 | 72% (66–77) n=291 | 62% (52–71) n=105 | 44% (38–50) n=298 |
| 6th Street Recruits | attacked | 1108 | 50% (46–54) n=533 | 1312 → 1030 | 21% | 150 / 412 / 546 | 71% (65–76) n=238 | 51% (44–58) n=193 | 41% (35–46) n=301 |
| Detonate | sold | 922 | 50% (47–54) n=678 | 1225 → 922 | 25% | 521 / 195 / 206 | 59% (54–64) n=313 | 46% (40–52) n=260 | 39% (32–46) n=204 |
| Animals Wrecker | played | 903 | 52% (49–56) n=665 | 1101 → 903 | 18% | 0 / 638 / 265 | 66% (60–72) n=247 | 51% (42–59) n=130 | 46% (41–51) n=390 |
| 6th Street Recruits | played | 885 | 48% (44–52) n=657 | 1701 → 867 | 49% | 468 / 157 / 260 | 56% (50–61) n=314 | 46% (40–52) n=274 | 31% (25–38) n=189 |
| Dexter DeShawn: Off the Grid | ability | 862 | 44% (40–48) n=622 | 2851 → 862 | 70% | 11 / 117 / 734 | 70% (65–75) n=323 | 24% (17–33) n=108 | 18% (14–23) n=286 |
| Zetatech Faceplate | sold | 837 | 49% (45–53) n=631 | 1664 → 837 | 50% | 285 / 333 / 219 | 61% (55–67) n=267 | 42% (35–50) n=166 | 42% (37–48) n=294 |
| Rockn' Rockerboy | played | 817 | 52% (48–56) n=621 | 1280 → 817 | 36% | 376 / 216 / 225 | 65% (60–70) n=314 | 51% (44–57) n=200 | 32% (26–39) n=207 |
| Mantis Blades | sold | 773 | 52% (48–55) n=630 | 1008 → 773 | 23% | 519 / 104 / 150 | 59% (53–64) n=294 | 49% (43–55) n=250 | 39% (32–48) n=147 |
| Adam Smasher: Ender of Legends | called | 770 | 50% (46–53) n=770 | 770 → 770 | 0% | 291 / 270 / 209 | 58% (54–63) n=501 | 39% (30–49) n=98 | 30% (24–38) n=171 |
| Bonnie and Clyde | sold | 746 | 52% (48–56) n=587 | 2114 → 746 | 65% | 129 / 344 / 273 | 60% (53–65) n=252 | 52% (43–60) n=122 | 43% (37–48) n=286 |
| Dexter DeShawn: Off the Grid | called | 745 | 47% (44–51) n=745 | 745 → 745 | 0% | 284 / 257 / 204 | 56% (51–60) n=445 | 32% (24–42) n=105 | 37% (30–44) n=195 |
| River Ward: Detective on the Hunt | called | 736 | 49% (46–53) n=736 | 736 → 736 | 0% | 284 / 274 / 178 | 57% (52–62) n=450 | 38% (29–47) n=112 | 36% (29–44) n=174 |
| Kerry Eurodyne: The Last Rockerboy | played | 703 | 49% (45–53) n=539 | 2596 → 661 | 75% | 189 / 153 / 361 | 69% (63–75) n=220 | 38% (32–45) n=183 | 35% (28–42) n=199 |

(31 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23776 | 8% | 0 / 2015 / 6348 / 9423 / 5805 / 185 |
| gig/steal | 5266 | 26% | 217 / 737 / 2259 / 2031 / 22 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2430 | 74% | 0 / 1518 / 910 / 2 / 0 / 0 |
| gigValue/adjust | 2174 | 11% | 0 / 21 / 220 / 157 / 1247 / 529 |
| mulligan | 968 | 24% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 893 | 71% | 0 / 893 / 0 / 0 / 0 / 0 |
| unit/defeat | 868 | 60% | 265 / 268 / 328 / 7 / 0 / 0 |
| unit/pump | 656 | 49% | 189 / 226 / 234 / 7 / 0 / 0 |
| unit/equip | 446 | 76% | 65 / 142 / 210 / 29 / 0 / 0 |
| card/defeatGear | 218 | 64% | 0 / 154 / 63 / 1 / 0 / 0 |
| card/trash | 120 | 50% | 0 / 120 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 117 | 83% | 75 / 21 / 21 / 0 / 0 / 0 |
| card/playFree | 115 | 100% | 97 / 15 / 3 / 0 / 0 / 0 |
| card/discard | 78 | 58% | 19 / 23 / 34 / 2 / 0 / 0 |
| card/search | 61 | 48% | 0 / 17 / 34 / 10 / 0 / 0 |
| card/defeat | 31 | 90% | 24 / 5 / 2 / 0 / 0 / 0 |
| yesno/draw | 13 | 100% | 0 / 13 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 60% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2269 attacks. Reacted to 581 (deck won 41% (37–46) n=484): stole 333, stoleNothing 2, attackerGone 28, targetGone 182, bothGone 36. Let 1688 resolve (46% (42–50) n=632): stole 1234, stoleNothing 8, attackerGone 9, targetGone 390, bothGone 47. Choices: block 155, call 427, endReact 1807, ability 32, play 9.

## NC-02 Stormrider Stampede (GGR) — 968 games, 50% won, 43607 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| MaxTac AV | attacked | 1388 | 57% (53–61) n=557 | 1432 → 1276 | 11% | 0 / 645 / 743 | 72% (67–77) n=322 | 64% (56–72) n=135 | 51% (46–56) n=338 |
| Pepe Najarro: Working Doubles | attacked | 1227 | 50% (46–54) n=549 | 1352 → 1108 | 18% | 96 / 476 / 655 | 69% (63–74) n=273 | 48% (40–56) n=157 | 41% (35–46) n=330 |
| 6th Street Recruits | attacked | 1102 | 49% (45–54) n=512 | 1241 → 1017 | 18% | 115 / 415 / 572 | 71% (65–76) n=227 | 49% (42–56) n=181 | 42% (37–48) n=307 |
| Sandayu Oda: Hanako's Guardian | attacked | 940 | 55% (51–59) n=503 | 1029 → 897 | 13% | 0 / 208 / 732 | 78% (73–83) n=285 | 57% (45–68) n=72 | 40% (34–46) n=285 |
| Synapse Burnout | sold | 885 | 53% (49–57) n=643 | 1389 → 885 | 36% | 464 / 228 / 193 | 65% (59–70) n=296 | 45% (39–51) n=247 | 47% (41–54) n=224 |
| MaxTac AV | played | 869 | 53% (49–56) n=661 | 1202 → 869 | 28% | 385 / 275 / 209 | 63% (57–68) n=317 | 51% (44–57) n=215 | 38% (32–44) n=251 |
| Corporate Surveillance | sold | 868 | 51% (47–55) n=645 | 1655 → 868 | 48% | 283 / 363 / 222 | 61% (55–66) n=279 | 40% (34–47) n=207 | 48% (42–54) n=278 |
| Detonate | sold | 865 | 54% (50–58) n=655 | 1377 → 865 | 37% | 430 / 230 / 205 | 64% (58–69) n=302 | 47% (40–53) n=210 | 49% (43–56) n=237 |
| Valentino Street Racer | played | 863 | 47% (43–51) n=629 | 2103 → 782 | 63% | 199 / 384 / 280 | 59% (53–65) n=255 | 37% (31–43) n=218 | 41% (35–47) n=248 |
| Pepe Najarro: Working Doubles | played | 851 | 48% (44–52) n=644 | 1767 → 840 | 52% | 360 / 264 / 227 | 59% (54–65) n=269 | 40% (34–47) n=245 | 40% (33–46) n=222 |
| Valentino Street Racer | attacked | 848 | 48% (43–52) n=488 | 1122 → 769 | 31% | 39 / 252 / 557 | 70% (63–75) n=231 | 49% (40–57) n=127 | 33% (28–39) n=261 |
| Padre: Man of the Cross | ability | 836 | 42% (38–46) n=566 | 3159 → 836 | 74% | 7 / 186 / 643 | 60% (54–65) n=327 | 28% (21–38) n=109 | 18% (14–23) n=265 |
| 6th Street Recruits | played | 816 | 50% (46–54) n=624 | 1716 → 811 | 53% | 351 / 239 / 226 | 60% (54–66) n=248 | 44% (38–50) n=257 | 40% (33–46) n=222 |
| Peace Offering | sold | 778 | 53% (49–57) n=596 | 1887 → 778 | 59% | 187 / 359 / 232 | 65% (59–71) n=248 | 39% (32–47) n=156 | 49% (43–55) n=285 |
| Adam Smasher: Ender of Legends | called | 701 | 51% (47–54) n=701 | 701 → 701 | 0% | 256 / 300 / 145 | 56% (51–61) n=439 | 40% (31–49) n=108 | 43% (35–51) n=154 |

(28 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23455 | 9% | 0 / 2035 / 6665 / 10392 / 4242 / 121 |
| gig/steal | 5411 | 31% | 271 / 819 / 2429 / 1852 / 40 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 1981 | 59% | 0 / 1235 / 732 / 14 / 0 / 0 |
| unit/ready | 1307 | 73% | 0 / 661 / 622 / 24 / 0 / 0 |
| unit/spend | 1034 | 76% | 553 / 328 / 152 / 1 / 0 / 0 |
| gigValue/setGig | 973 | 9% | 1 / 3 / 7 / 89 / 282 / 591 |
| mulligan | 968 | 18% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 902 | 59% | 0 / 902 / 0 / 0 / 0 / 0 |
| gig/swapGive | 867 | 35% | 0 / 67 / 649 / 147 / 4 / 0 |
| gig/swapTake | 705 | 47% | 128 / 194 / 241 / 136 / 6 / 0 |
| unit/adrenaline | 674 | 57% | 302 / 220 / 151 / 1 / 0 / 0 |
| unit/equip | 522 | 88% | 63 / 161 / 269 / 29 / 0 / 0 |
| gigValue/adjust | 294 | 4% | 0 / 0 / 1 / 2 / 25 / 266 |
| unit/defeat | 264 | 51% | 34 / 75 / 145 / 10 / 0 / 0 |
| unit/sacrifice | 99 | 82% | 59 / 24 / 16 / 0 / 0 / 0 |
| card/discard | 82 | 45% | 11 / 18 / 51 / 2 / 0 / 0 |
| unit/pump | 69 | 65% | 13 / 35 / 21 / 0 / 0 / 0 |
| card/search | 65 | 49% | 0 / 15 / 45 / 5 / 0 / 0 |
| card/defeat | 44 | 91% | 36 / 6 / 2 / 0 / 0 / 0 |
| yesno/draw | 13 | 100% | 0 / 13 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 4 | 50% | 0 / 4 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 1809 attacks. Reacted to 751 (deck won 42% (38–46) n=575): stole 439, attackerGone 52, targetGone 220, bothGone 40. Let 1058 resolve (43% (39–47) n=504): stole 754, stoleNothing 4, attackerGone 5, targetGone 264, bothGone 31. Choices: call 595, endReact 1174, block 135, play 77.

## NC-03 Static Shock (BBR) — 968 games, 31% won, 45750 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1338 | 34% (30–38) n=563 | 1492 → 1214 | 19% | 129 / 530 / 679 | 50% (45–56) n=305 | 39% (32–46) n=191 | 26% (21–31) n=317 |
| Psycho Squad | attacked | 1282 | 29% (25–33) n=557 | 1417 → 1171 | 17% | 121 / 500 / 661 | 45% (39–51) n=272 | 33% (27–40) n=198 | 21% (17–26) n=329 |
| Wakako Okada: Peace and Harmony | ability | 1071 | 27% (23–30) n=676 | 2992 → 1071 | 64% | 4 / 253 / 814 | 45% (40–50) n=362 | 10% (6–17) n=116 | 6% (4–8) n=358 |
| Alt Cunningham: Soulkiller Architect | ability | 1034 | 29% (26–33) n=703 | 2997 → 1034 | 65% | 3 / 153 / 878 | 48% (43–53) n=351 | 22% (16–30) n=125 | 9% (7–13) n=381 |
| 6th Street Recruits | played | 1009 | 32% (28–35) n=703 | 1546 → 1006 | 35% | 406 / 345 / 258 | 41% (36–46) n=376 | 29% (24–35) n=260 | 15% (11–21) n=229 |
| Psycho Squad | played | 999 | 28% (25–31) n=693 | 1522 → 997 | 34% | 357 / 355 / 287 | 36% (31–41) n=346 | 24% (19–29) n=258 | 17% (12–22) n=247 |
| Jacked-In Voodoo Boy | played | 962 | 31% (28–34) n=693 | 1673 → 901 | 46% | 343 / 363 / 256 | 41% (36–46) n=416 | 21% (16–27) n=187 | 9% (6–14) n=177 |
| Dexter DeShawn: Off the Grid | ability | 956 | 27% (24–31) n=624 | 3027 → 956 | 68% | 2 / 230 / 724 | 47% (41–52) n=336 | 12% (7–20) n=92 | 7% (5–10) n=339 |
| Floor It | sold | 721 | 33% (29–37) n=568 | 1256 → 721 | 43% | 346 / 191 / 184 | 40% (34–46) n=274 | 29% (23–36) n=191 | 25% (19–32) n=174 |
| Dexter DeShawn: Off the Grid | called | 713 | 31% (28–34) n=713 | 713 → 713 | 0% | 252 / 332 / 129 | 39% (34–43) n=480 | 15% (9–24) n=92 | 16% (11–22) n=141 |
| Wakako Okada: Peace and Harmony | called | 707 | 33% (30–37) n=707 | 707 → 707 | 0% | 239 / 338 / 130 | 38% (33–42) n=483 | 20% (13–30) n=83 | 25% (18–33) n=141 |
| Trust No One | sold | 697 | 34% (30–38) n=544 | 1215 → 697 | 43% | 351 / 183 / 163 | 42% (36–49) n=226 | 32% (26–38) n=223 | 22% (16–29) n=161 |
| Alt Cunningham: Soulkiller Architect | called | 691 | 32% (29–36) n=691 | 691 → 691 | 0% | 244 / 311 / 136 | 39% (35–44) n=480 | 20% (13–29) n=91 | 13% (8–20) n=120 |
| Three Mouths, One Desire | sold | 672 | 29% (26–33) n=535 | 1995 → 672 | 66% | 91 / 361 / 220 | 39% (33–45) n=253 | 24% (17–33) n=113 | 19% (15–25) n=237 |
| Meredith Stout: Stone Cold Corpo | played | 642 | 30% (26–34) n=542 | 1666 → 639 | 62% | 75 / 271 / 296 | 41% (34–48) n=213 | 33% (25–41) n=138 | 18% (14–23) n=234 |

(35 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23886 | 9% | 0 / 1941 / 6128 / 10283 / 5458 / 76 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3836 | 32% | 236 / 775 / 1618 / 1180 / 27 / 0 |
| react | 2813 | 62% | 0 / 1750 / 1049 / 14 / 0 / 0 |
| gigValue/adjust | 2673 | 9% | 0 / 29 / 92 / 174 / 1659 / 719 |
| mode/mode | 1852 | 80% | 0 / 1852 / 0 / 0 / 0 / 0 |
| unit/weaken | 1063 | 69% | 397 / 353 / 301 / 12 / 0 / 0 |
| mulligan | 968 | 7% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 827 | 51% | 0 / 131 / 677 / 18 / 1 / 0 |
| card/discard | 826 | 60% | 208 / 363 / 252 / 3 / 0 / 0 |
| unit/bottomdeck | 784 | 85% | 609 / 111 / 62 / 2 / 0 / 0 |
| unit/pump | 748 | 49% | 165 / 298 / 283 / 2 / 0 / 0 |
| card/playFromTrash | 629 | 76% | 373 / 177 / 78 / 1 / 0 / 0 |
| card/freePlay | 278 | 77% | 0 / 142 / 133 / 3 / 0 / 0 |
| yesno/discardFor | 226 | 100% | 0 / 226 / 0 / 0 / 0 / 0 |
| unit/equip | 142 | 84% | 16 / 25 / 81 / 20 / 0 / 0 |
| unit/cantAttack | 132 | 61% | 36 / 46 / 49 / 1 / 0 / 0 |
| unit/sacrifice | 97 | 92% | 77 / 15 / 5 / 0 / 0 / 0 |
| card/defeat | 38 | 95% | 28 / 8 / 2 / 0 / 0 / 0 |
| unit/call | 37 | 100% | 0 / 13 / 24 / 0 / 0 / 0 |
| mode/foolOnTheHill | 10 | 60% | 0 / 10 / 0 / 0 / 0 / 0 |
| yesno/draw | 7 | 100% | 0 / 7 / 0 / 0 / 0 / 0 |
| card/discardForNothing | 5 | 0% | 0 / 3 / 2 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 2570 attacks. Reacted to 957 (deck won 25% (22–29) n=671): stole 441, stoleNothing 15, attackerGone 35, targetGone 412, bothGone 54. Let 1613 resolve (27% (24–31) n=627): stole 1100, stoleNothing 17, attackerGone 4, targetGone 453, bothGone 39. Choices: call 626, block 374, endReact 1736, play 77.

## NC-04 Chrome Rockers (YYR) — 968 games, 42% won, 43979 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Rockn' Rockerboy | attacked | 1355 | 48% (43–52) n=527 | 1387 → 1237 | 11% | 0 / 571 / 784 | 62% (57–68) n=305 | 64% (55–72) n=124 | 37% (32–43) n=317 |
| 6th Street Recruits | attacked | 1152 | 44% (40–48) n=514 | 1306 → 1067 | 18% | 123 / 406 / 623 | 66% (60–72) n=231 | 46% (39–53) n=184 | 34% (29–39) n=301 |
| Zetatech Faceplate | sold | 970 | 42% (39–46) n=694 | 2544 → 970 | 62% | 109 / 439 / 422 | 55% (50–61) n=298 | 40% (33–48) n=154 | 33% (29–38) n=362 |
| MaxTac Suppression Team | attacked | 955 | 49% (45–54) n=468 | 1061 → 895 | 16% | 0 / 293 / 662 | 70% (64–75) n=258 | 56% (47–65) n=112 | 32% (26–38) n=256 |
| Detonate | sold | 950 | 41% (38–45) n=684 | 1364 → 950 | 30% | 506 / 230 / 214 | 49% (43–54) n=321 | 44% (38–50) n=279 | 25% (20–31) n=207 |
| Meredith Stout: Stone Cold Corpo | played | 947 | 42% (39–46) n=691 | 2571 → 914 | 64% | 159 / 279 / 509 | 61% (55–67) n=269 | 35% (29–42) n=190 | 32% (27–37) n=343 |
| Rockn' Rockerboy | played | 918 | 42% (38–45) n=688 | 1262 → 917 | 27% | 336 / 294 / 288 | 52% (47–58) n=345 | 38% (32–45) n=208 | 25% (20–31) n=252 |
| Dexter DeShawn: One Last Chance | played | 902 | 41% (38–45) n=664 | 2037 → 857 | 58% | 305 / 301 / 296 | 52% (47–58) n=300 | 37% (32–43) n=258 | 27% (22–33) n=214 |
| The Heist | sold | 878 | 44% (40–48) n=643 | 1655 → 878 | 47% | 295 / 350 / 233 | 52% (46–58) n=289 | 41% (35–48) n=218 | 38% (32–44) n=244 |
| Dexter DeShawn: One Last Chance | attacked | 876 | 41% (37–45) n=474 | 1135 → 811 | 29% | 92 / 258 / 526 | 59% (52–65) n=207 | 48% (40–55) n=166 | 31% (26–37) n=256 |
| 6th Street Recruits | played | 833 | 42% (39–46) n=626 | 1676 → 816 | 51% | 376 / 230 / 227 | 50% (44–56) n=279 | 43% (37–49) n=254 | 27% (21–34) n=199 |
| MaxTac Suppression Team | played | 787 | 44% (40–48) n=618 | 1897 → 786 | 59% | 136 / 353 / 298 | 56% (50–62) n=269 | 45% (37–52) n=159 | 29% (24–35) n=272 |
| Mantis Blades | sold | 784 | 42% (38–46) n=601 | 1291 → 784 | 39% | 391 / 165 / 228 | 50% (45–56) n=294 | 39% (32–46) n=196 | 28% (22–35) n=197 |
| Royce: Psycho on the Edge | called | 772 | 41% (38–45) n=772 | 772 → 772 | 0% | 263 / 317 / 192 | 49% (44–53) n=492 | 33% (25–42) n=113 | 26% (20–34) n=167 |
| Viktor Vektor: Sit Down and Relax | called | 756 | 42% (38–45) n=756 | 756 → 756 | 0% | 307 / 283 / 166 | 50% (45–54) n=491 | 36% (27–45) n=106 | 21% (16–28) n=159 |

(28 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24586 | 10% | 0 / 2139 / 6259 / 9647 / 6292 / 249 |
| gig/steal | 5319 | 29% | 371 / 881 / 2102 / 1916 / 49 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3596 | 74% | 0 / 2185 / 1399 / 12 / 0 / 0 |
| gigValue/adjust | 2450 | 14% | 0 / 0 / 196 / 332 / 1320 / 602 |
| unit/equip | 1269 | 73% | 171 / 266 / 679 / 153 / 0 / 0 |
| mulligan | 968 | 20% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 941 | 86% | 20 / 620 / 293 / 8 / 0 / 0 |
| card/trash | 309 | 51% | 0 / 309 / 0 / 0 / 0 / 0 |
| card/playFree | 301 | 95% | 234 / 62 / 5 / 0 / 0 / 0 |
| unit/sacrifice | 160 | 71% | 74 / 49 / 36 / 1 / 0 / 0 |
| card/discard | 83 | 48% | 17 / 22 / 44 / 0 / 0 / 0 |
| unit/protect | 62 | 63% | 8 / 29 / 25 / 0 / 0 / 0 |
| card/defeat | 32 | 91% | 27 / 3 / 2 / 0 / 0 / 0 |
| yesno/playFree | 18 | 100% | 0 / 18 / 0 / 0 / 0 / 0 |
| yesno/draw | 6 | 100% | 0 / 6 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 4 | 0% | 0 / 4 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 3 | 67% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 3298 attacks. Reacted to 821 (deck won 40% (36–44) n=590): stole 388, stoleNothing 1, attackerGone 28, targetGone 307, bothGone 97. Let 2477 resolve (41% (38–44) n=757): stole 1771, stoleNothing 14, attackerGone 9, targetGone 636, bothGone 47. Choices: endReact 2659, call 454, block 280, ability 131, play 72.

## NC-05 Emperor's Guard (GGB) — 968 games, 46% won, 44828 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| MaxTac AV | attacked | 1384 | 53% (49–57) n=572 | 1420 → 1289 | 9% | 0 / 647 / 737 | 68% (63–73) n=327 | 61% (53–69) n=127 | 43% (38–49) n=323 |
| Psycho Squad | attacked | 1346 | 49% (45–53) n=593 | 1447 → 1235 | 15% | 105 / 495 / 746 | 67% (61–72) n=319 | 51% (43–58) n=188 | 38% (33–44) n=330 |
| Pepe Najarro: Working Doubles | attacked | 1168 | 48% (43–52) n=537 | 1302 → 1094 | 16% | 95 / 475 / 598 | 69% (63–75) n=254 | 52% (45–59) n=190 | 38% (33–44) n=317 |
| Corporate Surveillance | sold | 1066 | 45% (42–49) n=721 | 1481 → 1066 | 28% | 528 / 247 / 291 | 55% (50–60) n=350 | 42% (36–48) n=291 | 31% (26–37) n=249 |
| Corpo Security | played | 1006 | 46% (42–49) n=703 | 1811 → 962 | 47% | 325 / 363 / 318 | 55% (50–60) n=420 | 39% (32–47) n=176 | 26% (21–32) n=235 |
| Riot Shield | sold | 997 | 45% (41–49) n=696 | 1214 → 997 | 18% | 502 / 226 / 269 | 55% (50–60) n=352 | 39% (34–45) n=267 | 36% (30–43) n=228 |
| Psycho Squad | played | 977 | 47% (43–50) n=707 | 1736 → 966 | 44% | 341 / 327 / 309 | 52% (47–58) n=329 | 47% (41–53) n=240 | 36% (31–42) n=269 |
| MaxTac AV | played | 920 | 48% (45–52) n=689 | 1339 → 918 | 31% | 402 / 248 / 270 | 60% (55–65) n=345 | 46% (39–52) n=235 | 35% (30–42) n=238 |
| Pepe Najarro: Working Doubles | played | 902 | 46% (43–50) n=652 | 1800 → 891 | 51% | 335 / 279 / 288 | 60% (54–65) n=289 | 42% (36–48) n=251 | 30% (25–37) n=243 |
| Peace Offering | sold | 847 | 49% (45–53) n=626 | 1813 → 847 | 53% | 315 / 306 / 226 | 59% (54–65) n=296 | 50% (42–57) n=175 | 37% (31–43) n=265 |
| Floor It | sold | 776 | 47% (43–51) n=619 | 1712 → 776 | 55% | 288 / 239 / 249 | 57% (52–63) n=284 | 44% (37–51) n=188 | 36% (30–43) n=224 |
| Sandayu Oda: Hanako's Guardian | attacked | 760 | 51% (46–55) n=437 | 834 → 735 | 12% | 0 / 198 / 562 | 72% (66–78) n=225 | 58% (46–69) n=67 | 33% (27–39) n=239 |
| Hanako Arasaka: Daughter of the Emperor | ability | 720 | 36% (32–40) n=508 | 2823 → 720 | 74% | 6 / 128 / 586 | 60% (54–66) n=244 | 20% (14–29) n=109 | 15% (11–20) n=263 |
| Goro Takemura: Vengeful Bodyguard | called | 709 | 45% (41–48) n=709 | 709 → 709 | 0% | 259 / 280 / 170 | 51% (46–55) n=447 | 38% (30–47) n=123 | 31% (24–39) n=139 |
| Jackie Welles: Pour One Out For Me | called | 698 | 45% (41–48) n=698 | 698 → 698 | 0% | 265 / 254 / 179 | 55% (50–59) n=429 | 31% (24–40) n=127 | 26% (20–34) n=142 |

(33 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23919 | 8% | 0 / 1790 / 6451 / 10476 / 5073 / 129 |
| gig/steal | 4633 | 31% | 136 / 753 / 2180 / 1535 / 29 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3221 | 59% | 0 / 1890 / 1290 / 41 / 0 / 0 |
| unit/ready | 1652 | 74% | 0 / 882 / 756 / 14 / 0 / 0 |
| gig/swapGive | 1637 | 37% | 26 / 116 / 998 / 488 / 9 / 0 |
| gig/swapTake | 1459 | 38% | 145 / 270 / 575 / 453 / 16 / 0 |
| mulligan | 968 | 11% | 0 / 968 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 561 | 22% | 0 / 27 / 203 / 158 / 138 / 35 |
| unit/defeat | 554 | 66% | 218 / 155 / 180 / 1 / 0 / 0 |
| unit/adrenaline | 520 | 50% | 199 / 185 / 135 / 1 / 0 / 0 |
| unit/spend | 489 | 74% | 225 / 178 / 85 / 1 / 0 / 0 |
| unit/blocker | 424 | 51% | 107 / 167 / 149 / 1 / 0 / 0 |
| card/discard | 375 | 46% | 15 / 82 / 267 / 11 / 0 / 0 |
| gigValue/setGig | 210 | 9% | 0 / 3 / 10 / 28 / 45 / 124 |
| unit/weaken | 180 | 64% | 38 / 63 / 79 / 0 / 0 / 0 |
| unit/sacrifice | 93 | 78% | 56 / 18 / 17 / 2 / 0 / 0 |
| unit/equip | 51 | 82% | 13 / 3 / 26 / 9 / 0 / 0 |
| yesno/draw | 7 | 100% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 3 | 67% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 2814 attacks. Reacted to 1104 (deck won 42% (39–46) n=726): stole 387, stoleNothing 2, attackerGone 48, targetGone 606, bothGone 61. Let 1710 resolve (44% (41–48) n=635): stole 1162, stoleNothing 11, attackerGone 2, targetGone 423, bothGone 112. Choices: endReact 1902, block 608, play 138, ability 74, call 499.

## NC-06 Metal Over Meat (YYY) — 968 games, 32% won, 36317 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Rockn' Rockerboy | attacked | 1256 | 40% (36–44) n=511 | 1322 → 1133 | 14% | 0 / 542 / 714 | 62% (56–68) n=249 | 56% (46–65) n=104 | 28% (24–33) n=335 |
| Safety Override | sold | 1076 | 34% (31–37) n=737 | 1293 → 1076 | 17% | 609 / 226 / 241 | 42% (36–47) n=337 | 31% (26–36) n=310 | 28% (22–34) n=238 |
| Rockn' Rockerboy | played | 910 | 35% (31–38) n=655 | 1199 → 908 | 24% | 321 / 349 / 240 | 46% (41–52) n=325 | 36% (30–43) n=193 | 18% (14–23) n=268 |
| MaxTac Suppression Team | attacked | 905 | 39% (35–44) n=447 | 1039 → 841 | 19% | 0 / 311 / 594 | 59% (52–66) n=203 | 60% (50–69) n=100 | 29% (24–34) n=282 |
| Augmented Negotiators | played | 863 | 34% (31–38) n=636 | 2303 → 818 | 64% | 275 / 240 / 348 | 50% (44–57) n=227 | 30% (25–36) n=267 | 25% (20–31) n=245 |
| Secondhand Bombus | played | 796 | 33% (29–37) n=601 | 3185 → 764 | 76% | 77 / 304 / 415 | 47% (41–52) n=305 | 29% (22–38) n=130 | 16% (12–21) n=253 |
| River Ward: Detective on the Hunt | called | 784 | 32% (28–35) n=784 | 784 → 784 | 0% | 397 / 243 / 144 | 43% (38–48) n=404 | 20% (15–25) n=238 | 18% (13–25) n=142 |
| Dum Dum: Maelstrom Triggerman | called | 781 | 33% (29–36) n=781 | 781 → 781 | 0% | 432 / 209 / 140 | 43% (38–48) n=388 | 23% (18–28) n=268 | 22% (15–30) n=125 |
| Muamar Reyes: El Capitán | ability | 738 | 30% (26–34) n=520 | 3366 → 738 | 78% | 124 / 115 / 499 | 53% (47–60) n=227 | 22% (16–29) n=144 | 8% (5–12) n=230 |
| MaxTac Suppression Team | played | 735 | 34% (31–38) n=584 | 1811 → 735 | 59% | 166 / 342 / 227 | 48% (42–54) n=246 | 28% (21–35) n=174 | 24% (19–30) n=235 |
| Muamar Reyes: El Capitán | called | 729 | 33% (29–36) n=729 | 729 → 729 | 0% | 421 / 192 / 116 | 39% (35–44) n=386 | 29% (24–35) n=223 | 18% (12–26) n=120 |
| Jackie Welles: Ride or Die Choom | played | 711 | 38% (34–42) n=548 | 1657 → 711 | 57% | 0 / 269 / 442 | 62% (55–68) n=203 | 46% (35–58) n=69 | 25% (21–30) n=343 |
| Zetatech Faceplate | sold | 693 | 35% (31–39) n=566 | 1133 → 693 | 39% | 263 / 261 / 169 | 51% (45–58) n=227 | 25% (20–32) n=197 | 26% (21–33) n=205 |
| Live with the Aftermath | sold | 683 | 34% (30–38) n=538 | 1776 → 683 | 62% | 195 / 258 / 230 | 43% (37–50) n=230 | 33% (25–41) n=132 | 26% (21–32) n=244 |
| Gorilla Arms | sold | 665 | 35% (31–39) n=573 | 1087 → 665 | 39% | 321 / 202 / 142 | 43% (37–49) n=266 | 30% (24–38) n=174 | 24% (18–30) n=186 |

(31 more card uses in the JSON report.)

Legal but never taken: Safety Override (played, legal in 1211 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 21069 | 9% | 0 / 1575 / 5377 / 8839 / 5089 / 189 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3440 | 32% | 107 / 536 / 1308 / 1470 / 19 / 0 |
| react | 3336 | 64% | 0 / 1876 / 1431 / 29 / 0 / 0 |
| gigValue/adjust | 1399 | 19% | 0 / 1 / 168 / 254 / 740 / 236 |
| mulligan | 968 | 52% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/muamarCall | 891 | 55% | 0 / 891 / 0 / 0 / 0 / 0 |
| unit/protect | 461 | 43% | 120 / 172 / 164 / 5 / 0 / 0 |
| unit/pump | 167 | 22% | 26 / 44 / 95 / 2 / 0 / 0 |
| card/defeatGear | 166 | 84% | 0 / 124 / 42 / 0 / 0 / 0 |
| unit/sacrifice | 161 | 67% | 76 / 42 / 42 / 1 / 0 / 0 |
| card/discard | 137 | 62% | 6 / 64 / 61 / 6 / 0 / 0 |
| unit/defeat | 124 | 99% | 108 / 15 / 1 / 0 / 0 / 0 |
| unit/equip | 69 | 72% | 11 / 24 / 31 / 3 / 0 / 0 |
| card/trash | 20 | 50% | 0 / 20 / 0 / 0 / 0 / 0 |
| yesno/draw | 18 | 100% | 0 / 18 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 15 | 47% | 0 / 15 / 0 / 0 / 0 / 0 |
| card/playFree | 4 | 100% | 4 / 0 / 0 / 0 / 0 / 0 |

Reaction windows: 2904 attacks. Reacted to 1012 (deck won 30% (27–34) n=675): stole 246, attackerGone 3, targetGone 671, bothGone 26, noneGone 66. Let 1892 resolve (33% (30–37) n=689): stole 1350, stoleNothing 25, attackerGone 3, targetGone 445, bothGone 68, noneGone 1. Choices: endReact 2134, block 762, call 407, ability 14, play 19.

## NC-07 Braindance Burn (RRB) — 968 games, 50% won, 42171 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Psycho Squad | attacked | 1315 | 53% (49–57) n=574 | 1521 → 1223 | 20% | 137 / 530 / 648 | 77% (72–82) n=262 | 54% (47–61) n=193 | 44% (39–49) n=360 |
| Animals Wrecker | attacked | 1260 | 60% (56–64) n=508 | 1179 → 1110 | 6% | 0 / 350 / 910 | 85% (80–89) n=232 | 77% (69–84) n=124 | 54% (49–59) n=391 |
| 6th Street Recruits | attacked | 1158 | 51% (47–55) n=539 | 1415 → 1081 | 24% | 101 / 474 / 583 | 70% (64–76) n=241 | 51% (43–58) n=165 | 43% (38–48) n=337 |
| Detonate | sold | 915 | 52% (48–56) n=680 | 1272 → 915 | 28% | 494 / 197 / 224 | 65% (60–70) n=324 | 40% (35–47) n=252 | 44% (38–51) n=215 |
| Animals Wrecker | played | 880 | 51% (48–55) n=653 | 1068 → 880 | 18% | 0 / 631 / 249 | 69% (63–75) n=219 | 48% (40–57) n=128 | 44% (39–49) n=400 |
| 6th Street Recruits | played | 849 | 48% (44–52) n=639 | 1638 → 839 | 49% | 455 / 147 / 247 | 61% (56–66) n=301 | 38% (33–45) n=260 | 30% (24–37) n=180 |
| Psycho Squad | played | 843 | 50% (46–54) n=654 | 1594 → 840 | 47% | 478 / 174 / 191 | 64% (59–70) n=286 | 42% (37–48) n=292 | 38% (31–45) n=170 |
| Dexter DeShawn: Off the Grid | ability | 816 | 46% (42–50) n=585 | 2915 → 816 | 72% | 17 / 100 / 699 | 71% (66–76) n=341 | 17% (11–25) n=102 | 19% (15–24) n=248 |
| Bonnie and Clyde | sold | 751 | 50% (46–54) n=580 | 2039 → 751 | 63% | 166 / 311 / 274 | 63% (57–69) n=240 | 43% (35–51) n=148 | 42% (36–48) n=268 |
| Judy Álvarez: Braindance Maestro | ability | 747 | 43% (39–47) n=552 | 2862 → 747 | 74% | 14 / 106 / 627 | 71% (65–76) n=281 | 21% (15–30) n=112 | 16% (12–21) n=251 |
| Adam Smasher: Ender of Legends | called | 739 | 52% (48–55) n=739 | 739 → 739 | 0% | 313 / 203 / 223 | 62% (57–66) n=468 | 36% (28–46) n=108 | 33% (26–40) n=163 |
| Dexter DeShawn: Off the Grid | called | 726 | 51% (47–54) n=726 | 726 → 726 | 0% | 312 / 216 / 198 | 63% (58–67) n=418 | 31% (23–40) n=113 | 37% (30–44) n=195 |
| Meredith Stout: Stone Cold Corpo | played | 724 | 47% (43–51) n=570 | 2151 → 713 | 67% | 228 / 206 / 290 | 68% (62–74) n=199 | 35% (29–42) n=208 | 39% (33–45) n=233 |
| Satori: Sword of Saburo | sold | 712 | 50% (45–54) n=557 | 1562 → 712 | 54% | 287 / 263 / 162 | 66% (60–72) n=226 | 38% (32–45) n=183 | 43% (36–49) n=225 |
| Judy Álvarez: Braindance Maestro | called | 709 | 52% (49–56) n=709 | 709 → 709 | 0% | 315 / 188 / 206 | 66% (61–70) n=431 | 36% (28–45) n=121 | 27% (21–35) n=157 |

(29 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23959 | 8% | 0 / 1948 / 6889 / 10209 / 4812 / 101 |
| gig/steal | 5064 | 27% | 217 / 663 / 2311 / 1845 / 28 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2308 | 62% | 0 / 1476 / 802 / 30 / 0 / 0 |
| gigValue/adjust | 1333 | 9% | 0 / 9 / 98 / 88 / 713 / 425 |
| unit/pump | 1152 | 53% | 345 / 406 / 395 / 6 / 0 / 0 |
| mulligan | 968 | 15% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 892 | 75% | 0 / 892 / 0 / 0 / 0 / 0 |
| unit/defeat | 878 | 63% | 289 / 276 / 300 / 13 / 0 / 0 |
| card/playFree | 507 | 78% | 0 / 188 / 305 / 14 / 0 / 0 |
| unit/equip | 491 | 83% | 100 / 139 / 200 / 52 / 0 / 0 |
| yesno/addToHand | 318 | 100% | 0 / 318 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 106 | 88% | 69 / 17 / 19 / 1 / 0 / 0 |
| card/search | 99 | 35% | 0 / 21 / 56 / 21 / 1 / 0 |
| unit/weaken | 94 | 72% | 28 / 36 / 30 / 0 / 0 / 0 |
| card/discard | 76 | 54% | 30 / 17 / 28 / 1 / 0 / 0 |
| card/defeat | 39 | 97% | 34 / 5 / 0 / 0 / 0 / 0 |
| yesno/draw | 8 | 100% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 6 | 0% | 0 / 6 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 2087 attacks. Reacted to 774 (deck won 38% (34–42) n=558): stole 370, stoleNothing 3, attackerGone 40, targetGone 305, bothGone 56. Let 1313 resolve (49% (45–53) n=568): stole 993, stoleNothing 12, attackerGone 6, targetGone 262, bothGone 40. Choices: block 291, endReact 1440, call 501, play 76.

## NC-08 Merc Contract (RRG) — 968 games, 50% won, 40789 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Animals Wrecker | attacked | 1205 | 63% (59–67) n=497 | 1145 → 1089 | 5% | 0 / 261 / 944 | 81% (76–86) n=221 | 86% (80–91) n=146 | 54% (49–59) n=345 |
| 6th Street Recruits | attacked | 1075 | 52% (48–56) n=519 | 1381 → 1022 | 26% | 111 / 429 / 535 | 68% (62–73) n=250 | 56% (49–63) n=169 | 43% (38–49) n=294 |
| Jackie Welles: Mama's Favorite | attacked | 1037 | 47% (43–51) n=603 | 1166 → 1037 | 11% | 0 / 398 / 639 | 65% (60–70) n=327 | 61% (51–70) n=100 | 34% (29–40) n=309 |
| Pepe Najarro: Working Doubles | attacked | 1032 | 52% (48–56) n=485 | 1244 → 965 | 22% | 115 / 424 / 493 | 68% (62–74) n=243 | 58% (51–65) n=173 | 44% (39–50) n=278 |
| Bonnie and Clyde | sold | 928 | 49% (45–53) n=671 | 2329 → 928 | 60% | 164 / 378 / 386 | 54% (48–59) n=311 | 53% (46–61) n=169 | 40% (35–46) n=318 |
| Peace Offering | sold | 889 | 50% (46–53) n=642 | 1712 → 889 | 48% | 315 / 357 / 217 | 56% (50–62) n=296 | 49% (42–55) n=204 | 41% (36–48) n=256 |
| V: Streetkid | attacked | 851 | 41% (37–45) n=535 | 1026 → 851 | 17% | 120 / 219 / 512 | 53% (47–58) n=320 | 57% (47–68) n=80 | 29% (24–35) n=257 |
| Detonate | sold | 850 | 52% (48–56) n=625 | 1205 → 850 | 29% | 432 / 235 / 183 | 52% (46–57) n=297 | 57% (50–63) n=230 | 44% (37–51) n=199 |
| Animals Wrecker | played | 818 | 56% (52–59) n=625 | 1169 → 818 | 30% | 0 / 518 / 300 | 68% (62–73) n=254 | 67% (58–75) n=124 | 42% (37–48) n=317 |
| 6th Street Recruits | played | 797 | 49% (45–53) n=623 | 1673 → 789 | 53% | 421 / 165 / 211 | 52% (46–57) n=297 | 49% (43–55) n=266 | 32% (25–40) n=147 |
| Pepe Najarro: Working Doubles | played | 765 | 50% (46–54) n=591 | 1652 → 763 | 54% | 403 / 155 / 207 | 58% (52–63) n=264 | 48% (42–54) n=261 | 35% (28–42) n=162 |
| Jackie Welles: Mama's Favorite | called | 737 | 52% (48–56) n=737 | 737 → 737 | 0% | 311 / 257 / 169 | 58% (54–63) n=483 | 54% (45–63) n=109 | 29% (22–37) n=145 |
| V: Streetkid | called | 733 | 50% (46–54) n=733 | 733 → 733 | 0% | 341 / 207 / 185 | 53% (49–57) n=526 | 51% (41–61) n=100 | 35% (26–44) n=107 |
| Adam Smasher: Ender of Legends | called | 730 | 50% (47–54) n=730 | 730 → 730 | 0% | 337 / 204 / 189 | 56% (52–60) n=508 | 45% (36–54) n=113 | 28% (21–38) n=109 |
| Mantis Blades | sold | 705 | 50% (46–54) n=591 | 996 → 705 | 29% | 439 / 101 / 165 | 55% (49–61) n=264 | 48% (42–54) n=245 | 36% (28–44) n=143 |

(34 more card uses in the JSON report.)

Legal but never taken: Jackie Welles: Mama's Favorite (Legend play, legal in 1441 turns), V: Streetkid (Legend play, legal in 1906 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23835 | 8% | 0 / 2054 / 6341 / 8666 / 6528 / 246 |
| gig/steal | 5766 | 30% | 339 / 803 / 2466 / 2127 / 31 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2279 | 66% | 0 / 1535 / 734 / 10 / 0 / 0 |
| mulligan | 968 | 7% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 676 | 79% | 400 / 139 / 82 / 55 / 0 / 0 |
| yesno/replaceDefeat | 607 | 20% | 0 / 607 / 0 / 0 / 0 / 0 |
| unit/defeat | 569 | 65% | 211 / 167 / 184 / 7 / 0 / 0 |
| card/playFree | 454 | 54% | 0 / 48 / 301 / 105 / 0 / 0 |
| unit/equip | 384 | 83% | 63 / 147 / 161 / 13 / 0 / 0 |
| unit/adrenaline | 355 | 58% | 160 / 129 / 66 / 0 / 0 / 0 |
| unit/ready | 326 | 90% | 0 / 218 / 108 / 0 / 0 / 0 |
| gigValue/adjust | 212 | 3% | 0 / 0 / 1 / 1 / 25 / 185 |
| gigValue/setGig | 160 | 3% | 0 / 0 / 6 / 12 / 25 / 117 |
| unit/sacrifice | 93 | 84% | 58 / 12 / 23 / 0 / 0 / 0 |
| card/discard | 87 | 46% | 20 / 16 / 48 / 3 / 0 / 0 |
| unit/pump | 78 | 72% | 39 / 20 / 18 / 1 / 0 / 0 |
| card/defeat | 41 | 83% | 29 / 9 / 3 / 0 / 0 / 0 |
| yesno/draw | 14 | 100% | 0 / 14 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 63% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 5 | 20% | 0 / 5 / 0 / 0 / 0 / 0 |

Reaction windows: 2123 attacks. Reacted to 723 (deck won 44% (39–48) n=547): stole 380, stoleNothing 3, attackerGone 32, targetGone 263, bothGone 44, noneGone 1. Let 1400 resolve (50% (46–54) n=565): stole 938, stoleNothing 6, attackerGone 18, targetGone 385, bothGone 49, noneGone 4. Choices: endReact 1505, call 499, block 229, play 46.

## Rainbow Fixer Stuff — 968 games, 44% won, 50360 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1465 | 48% (44–52) n=631 | 1541 → 1320 | 14% | 106 / 580 / 779 | 65% (59–70) n=326 | 44% (37–50) n=220 | 44% (40–50) n=380 |
| Pepe Najarro: Working Doubles | attacked | 1411 | 47% (43–51) n=609 | 1501 → 1288 | 14% | 89 / 536 / 786 | 65% (60–71) n=313 | 43% (36–51) n=180 | 40% (35–45) n=362 |
| 6th Street Recruits | played | 1092 | 44% (41–48) n=762 | 1718 → 1074 | 37% | 406 / 336 / 350 | 58% (52–63) n=333 | 37% (31–43) n=285 | 40% (35–46) n=312 |
| Valentino Street Racer | played | 1085 | 44% (40–47) n=756 | 1900 → 1022 | 46% | 207 / 562 / 316 | 51% (46–56) n=356 | 33% (27–39) n=215 | 40% (35–45) n=320 |
| Field Operator | played | 1058 | 43% (39–46) n=728 | 2222 → 984 | 56% | 125 / 578 / 355 | 50% (45–55) n=360 | 36% (30–44) n=181 | 36% (31–41) n=320 |
| Valentino Street Racer | attacked | 1053 | 45% (41–49) n=573 | 1407 → 939 | 33% | 27 / 369 / 657 | 61% (56–67) n=300 | 49% (40–57) n=136 | 34% (29–39) n=314 |
| Pepe Najarro: Working Doubles | played | 1041 | 45% (41–48) n=735 | 1605 → 1027 | 36% | 384 / 336 / 321 | 57% (51–62) n=335 | 34% (28–40) n=247 | 41% (36–47) n=298 |
| Field Operator | attacked | 1033 | 46% (42–50) n=562 | 1296 → 902 | 30% | 17 / 315 / 701 | 65% (59–70) n=277 | 57% (49–64) n=150 | 33% (28–38) n=325 |
| Detonate | sold | 941 | 43% (40–47) n=669 | 1619 → 941 | 42% | 389 / 279 / 273 | 51% (45–57) n=304 | 37% (31–44) n=233 | 42% (36–48) n=269 |
| Psycho Squad | attacked | 930 | 49% (45–54) n=462 | 1051 → 886 | 16% | 56 / 367 / 507 | 69% (63–75) n=246 | 45% (37–53) n=134 | 43% (37–49) n=251 |
| Synapse Burnout | sold | 928 | 43% (40–47) n=673 | 1665 → 928 | 44% | 422 / 242 / 264 | 53% (47–58) n=301 | 35% (29–42) n=226 | 35% (30–41) n=265 |
| Padre: Man of the Cross | ability | 892 | 34% (30–38) n=594 | 3420 → 892 | 74% | 5 / 197 / 690 | 52% (47–57) n=319 | 18% (12–25) n=133 | 14% (10–18) n=293 |
| Wakako Okada: Peace and Harmony | ability | 890 | 38% (34–42) n=607 | 3402 → 890 | 74% | 5 / 199 / 686 | 56% (50–61) n=348 | 18% (12–25) n=120 | 14% (10–18) n=269 |
| Adam Smasher: Ender of Legends | attacked | 707 | 46% (41–50) n=556 | 747 → 707 | 5% | 0 / 0 / 707 | 77% (71–82) n=216 | 71% (62–78) n=112 | 19% (15–24) n=308 |
| Psycho Squad | played | 707 | 45% (41–49) n=586 | 1185 → 700 | 41% | 255 / 213 / 239 | 59% (52–65) n=215 | 39% (32–46) n=187 | 38% (32–44) n=244 |

(30 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 27070 | 10% | 0 / 1484 / 6991 / 10320 / 7961 / 314 |
| gig/steal | 5143 | 31% | 206 / 762 / 2518 / 1621 / 36 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2989 | 55% | 0 / 1581 / 1344 / 64 / 0 / 0 |
| mode/mode | 2243 | 75% | 0 / 1858 / 385 / 0 / 0 / 0 |
| gigValue/adjust | 1218 | 8% | 0 / 0 / 3 / 60 / 682 / 473 |
| unit/weaken | 1111 | 65% | 311 / 414 / 372 / 14 / 0 / 0 |
| mulligan | 968 | 7% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/adrenaline | 965 | 54% | 383 / 308 / 268 / 6 / 0 / 0 |
| unit/spend | 899 | 66% | 433 / 277 / 189 / 0 / 0 / 0 |
| unit/equip | 894 | 91% | 70 / 269 / 456 / 99 / 0 / 0 |
| gigValue/setGig | 869 | 8% | 0 / 1 / 11 / 78 / 237 / 542 |
| unit/defeat | 567 | 38% | 29 / 90 / 392 / 56 / 0 / 0 |
| card/freePlay | 437 | 78% | 0 / 209 / 223 / 5 / 0 / 0 |
| unit/cantAttack | 328 | 58% | 82 / 129 / 116 / 1 / 0 / 0 |
| card/playFree | 162 | 91% | 0 / 106 / 56 / 0 / 0 / 0 |
| unit/pump | 152 | 66% | 16 / 68 / 65 / 3 / 0 / 0 |
| unit/ready | 127 | 100% | 0 / 127 / 0 / 0 / 0 / 0 |
| card/defeat | 94 | 95% | 78 / 15 / 1 / 0 / 0 / 0 |
| unit/sacrifice | 92 | 87% | 60 / 18 / 13 / 1 / 0 / 0 |
| unit/call | 83 | 100% | 0 / 42 / 41 / 0 / 0 / 0 |
| card/discard | 63 | 51% | 15 / 15 / 30 / 3 / 0 / 0 |
| yesno/draw | 9 | 100% | 0 / 9 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 4 | 25% | 0 / 4 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 2645 attacks. Reacted to 1162 (deck won 40% (37–44) n=749): stole 640, stoleNothing 18, attackerGone 117, targetGone 319, bothGone 68. Let 1483 resolve (41% (37–45) n=583): stole 964, stoleNothing 15, attackerGone 3, targetGone 466, bothGone 35. Choices: call 823, play 331, endReact 1658, block 177.

## RRB Wakako Midrange — 968 games, 41% won, 46173 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1554 | 46% (42–50) n=612 | 1746 → 1401 | 20% | 117 / 630 / 807 | 67% (61–72) n=273 | 44% (38–51) n=207 | 41% (36–46) n=430 |
| Psycho Squad | attacked | 1090 | 43% (39–48) n=474 | 1282 → 1019 | 21% | 94 / 459 / 537 | 62% (56–68) n=220 | 44% (36–51) n=158 | 36% (31–41) n=309 |
| Jacked-In Voodoo Boy | played | 956 | 38% (34–41) n=691 | 1575 → 894 | 43% | 497 / 249 / 210 | 47% (42–52) n=362 | 26% (21–32) n=251 | 28% (22–35) n=170 |
| Detonate | sold | 952 | 44% (40–48) n=676 | 1488 → 952 | 36% | 445 / 263 / 244 | 52% (47–58) n=324 | 39% (33–45) n=243 | 33% (28–40) n=242 |
| Yorinobu Arasaka: Steel Dragon | attacked | 945 | 52% (47–56) n=516 | 940 → 873 | 7% | 0 / 0 / 945 | 84% (78–88) n=215 | 74% (64–82) n=93 | 38% (33–44) n=352 |
| Yorinobu Arasaka: Steel Dragon | played | 931 | 45% (42–49) n=696 | 1143 → 931 | 19% | 0 / 500 / 431 | 62% (56–68) n=262 | 55% (45–65) n=87 | 33% (28–37) n=432 |
| Wakako Okada: Peace and Harmony | ability | 923 | 37% (34–41) n=619 | 3213 → 923 | 71% | 38 / 225 / 660 | 55% (50–60) n=363 | 18% (11–26) n=102 | 15% (11–19) n=295 |
| 6th Street Recruits | played | 901 | 42% (38–46) n=663 | 1421 → 894 | 37% | 455 / 271 / 175 | 55% (50–61) n=310 | 34% (29–40) n=268 | 31% (26–38) n=217 |
| Dexter DeShawn: Off the Grid | ability | 890 | 40% (36–44) n=611 | 3275 → 890 | 73% | 15 / 213 / 662 | 59% (54–64) n=347 | 25% (17–33) n=110 | 14% (10–18) n=294 |
| Mantis Blades | sold | 750 | 43% (39–47) n=609 | 1083 → 750 | 31% | 451 / 116 / 183 | 53% (47–58) n=293 | 36% (30–42) n=229 | 36% (29–43) n=167 |
| Dexter DeShawn: Off the Grid | called | 686 | 43% (39–46) n=686 | 686 → 686 | 0% | 288 / 273 / 125 | 52% (47–57) n=388 | 34% (26–42) n=127 | 27% (21–35) n=171 |
| Adam Smasher: Ender of Legends | called | 683 | 43% (40–47) n=683 | 683 → 683 | 0% | 259 / 259 / 165 | 51% (47–56) n=416 | 32% (24–41) n=111 | 29% (23–37) n=156 |
| Wakako Okada: Peace and Harmony | called | 664 | 44% (40–47) n=664 | 664 → 664 | 0% | 283 / 263 / 118 | 51% (46–56) n=397 | 33% (25–42) n=127 | 31% (24–39) n=140 |
| Floor It | sold | 649 | 45% (40–49) n=529 | 1575 → 649 | 59% | 200 / 245 / 204 | 59% (52–65) n=206 | 38% (31–46) n=168 | 34% (28–41) n=215 |
| Nocturne OP55 N1 | sold | 643 | 40% (36–44) n=517 | 2015 → 643 | 68% | 146 / 296 / 201 | 49% (42–55) n=217 | 34% (26–42) n=122 | 37% (31–43) n=238 |

(32 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24062 | 9% | 0 / 1934 / 6783 / 10485 / 4791 / 69 |
| gig/steal | 4258 | 29% | 227 / 617 / 1768 / 1618 / 28 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3107 | 60% | 0 / 1989 / 1074 / 44 / 0 / 0 |
| gigValue/adjust | 2330 | 7% | 0 / 5 / 72 / 225 / 1440 / 588 |
| mode/mode | 2125 | 82% | 0 / 1816 / 309 / 0 / 0 / 0 |
| unit/weaken | 1038 | 69% | 403 / 382 / 250 / 3 / 0 / 0 |
| mulligan | 968 | 18% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 941 | 70% | 381 / 239 / 303 / 18 / 0 / 0 |
| card/playFree | 785 | 74% | 0 / 364 / 406 / 15 / 0 / 0 |
| unit/pump | 672 | 58% | 197 / 279 / 191 / 5 / 0 / 0 |
| unit/equip | 667 | 85% | 95 / 189 / 316 / 67 / 0 / 0 |
| card/freePlay | 408 | 73% | 0 / 168 / 233 / 7 / 0 / 0 |
| card/discard | 225 | 81% | 21 / 142 / 61 / 1 / 0 / 0 |
| unit/cantAttack | 221 | 62% | 92 / 83 / 46 / 0 / 0 / 0 |
| unit/bottomdeck | 166 | 52% | 26 / 56 / 79 / 5 / 0 / 0 |
| unit/sacrifice | 87 | 85% | 57 / 20 / 10 / 0 / 0 / 0 |
| card/search | 86 | 42% | 0 / 23 / 49 / 13 / 1 / 0 |
| unit/call | 66 | 100% | 0 / 24 / 42 / 0 / 0 / 0 |
| card/defeat | 61 | 95% | 51 / 10 / 0 / 0 / 0 / 0 |
| yesno/draw | 13 | 100% | 0 / 13 / 0 / 0 / 0 / 0 |
| card/discardForNothing | 7 | 0% | 0 / 6 / 1 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 86% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 2757 attacks. Reacted to 1095 (deck won 33% (30–37) n=697): stole 514, stoleNothing 5, attackerGone 57, targetGone 455, bothGone 64. Let 1662 resolve (37% (33–40) n=665): stole 1216, stoleNothing 11, attackerGone 6, targetGone 365, bothGone 64. Choices: call 631, endReact 1851, block 451, play 174.

## RRG Dexter Midrange — 968 games, 67% won, 43351 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1437 | 70% (66–73) n=588 | 1667 → 1318 | 21% | 149 / 571 / 717 | 85% (80–88) n=326 | 61% (54–67) n=212 | 66% (60–70) n=351 |
| Pepe Najarro: Working Doubles | attacked | 1344 | 69% (65–72) n=574 | 1597 → 1231 | 23% | 122 / 547 / 675 | 84% (79–87) n=301 | 63% (55–70) n=175 | 64% (59–69) n=364 |
| Animals Wrecker | attacked | 1245 | 76% (72–79) n=533 | 1208 → 1125 | 7% | 0 / 354 / 891 | 90% (86–93) n=283 | 77% (69–84) n=119 | 71% (66–76) n=369 |
| Dexter DeShawn: Off the Grid | ability | 939 | 61% (58–65) n=646 | 3217 → 939 | 71% | 20 / 146 / 773 | 83% (79–86) n=415 | 27% (19–37) n=95 | 33% (27–39) n=265 |
| Detonate | sold | 903 | 68% (64–71) n=665 | 1436 → 903 | 37% | 413 / 293 / 197 | 75% (70–80) n=304 | 61% (54–67) n=232 | 63% (56–69) n=241 |
| 6th Street Recruits | played | 885 | 67% (63–70) n=664 | 1642 → 876 | 47% | 500 / 164 / 221 | 81% (76–85) n=315 | 58% (53–64) n=288 | 53% (46–61) n=169 |
| Animals Wrecker | played | 876 | 70% (67–74) n=650 | 1213 → 876 | 28% | 0 / 613 / 263 | 80% (75–85) n=242 | 65% (56–72) n=136 | 65% (60–70) n=366 |
| Yorinobu Arasaka: Steel Dragon | played | 872 | 71% (68–74) n=654 | 1095 → 872 | 20% | 0 / 460 / 412 | 84% (79–88) n=225 | 66% (57–75) n=104 | 64% (60–69) n=415 |
| Synapse Burnout | sold | 864 | 69% (65–72) n=640 | 1352 → 864 | 36% | 405 / 237 / 222 | 78% (73–82) n=307 | 61% (54–67) n=218 | 62% (55–68) n=225 |
| Pepe Najarro: Working Doubles | played | 855 | 66% (63–70) n=652 | 1596 → 844 | 47% | 485 / 172 / 198 | 77% (72–81) n=321 | 60% (54–66) n=267 | 48% (40–55) n=164 |
| Yorinobu Arasaka: Steel Dragon | attacked | 852 | 78% (74–81) n=496 | 839 → 785 | 6% | 0 / 0 / 852 | 94% (91–96) n=260 | 86% (78–91) n=99 | 69% (64–74) n=289 |
| Peace Offering | sold | 761 | 69% (65–73) n=591 | 1651 → 761 | 54% | 296 / 291 / 174 | 81% (75–85) n=248 | 62% (55–69) n=187 | 64% (57–69) n=242 |
| Adam Smasher: Ender of Legends | called | 748 | 69% (65–72) n=748 | 748 → 748 | 0% | 358 / 187 / 203 | 77% (73–81) n=509 | 53% (44–62) n=111 | 48% (40–57) n=128 |
| Dexter DeShawn: Off the Grid | called | 748 | 68% (65–72) n=748 | 748 → 748 | 0% | 376 / 206 / 166 | 77% (73–80) n=485 | 49% (40–58) n=113 | 56% (48–64) n=150 |
| Saburo Arasaka: Stubborn Patriarch | called | 729 | 67% (64–70) n=729 | 729 → 729 | 0% | 364 / 203 / 162 | 75% (71–79) n=466 | 50% (41–59) n=117 | 55% (47–63) n=146 |

(28 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23861 | 10% | 0 / 2055 / 6782 / 9685 / 5204 / 135 |
| gig/steal | 6016 | 29% | 261 / 818 / 2743 / 2181 / 13 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2367 | 63% | 0 / 1570 / 772 / 25 / 0 / 0 |
| gigValue/adjust | 1420 | 9% | 0 / 8 / 63 / 84 / 783 / 482 |
| unit/defeat | 1061 | 63% | 330 / 344 / 378 / 9 / 0 / 0 |
| mulligan | 968 | 17% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 912 | 65% | 0 / 912 / 0 / 0 / 0 / 0 |
| card/playFree | 791 | 76% | 0 / 294 / 485 / 12 / 0 / 0 |
| unit/pump | 718 | 61% | 270 / 264 / 181 / 3 / 0 / 0 |
| unit/equip | 624 | 86% | 85 / 183 / 287 / 69 / 0 / 0 |
| gigValue/setGig | 208 | 7% | 0 / 0 / 6 / 16 / 55 / 131 |
| unit/ready | 180 | 100% | 0 / 180 / 0 / 0 / 0 / 0 |
| card/search | 128 | 51% | 0 / 36 / 76 / 16 / 0 / 0 |
| unit/sacrifice | 103 | 82% | 68 / 18 / 15 / 2 / 0 / 0 |
| card/discard | 68 | 66% | 25 / 20 / 22 / 1 / 0 / 0 |
| card/defeat | 39 | 95% | 30 / 9 / 0 / 0 / 0 / 0 |
| yesno/draw | 10 | 100% | 0 / 10 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 3 | 67% | 0 / 3 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 50% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2170 attacks. Reacted to 779 (deck won 58% (53–62) n=547): stole 370, stoleNothing 1, attackerGone 62, targetGone 293, bothGone 53. Let 1391 resolve (66% (62–69) n=595): stole 984, stoleNothing 14, attackerGone 8, targetGone 336, bothGone 49. Choices: endReact 1502, block 298, call 487, play 80.

## RRY Smasher Aggro — 968 games, 52% won, 40218 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Animals Wrecker | attacked | 1100 | 64% (60–68) n=464 | 1035 → 994 | 4% | 0 / 266 / 834 | 84% (78–88) n=222 | 74% (65–82) n=105 | 57% (52–62) n=334 |
| Rockn' Rockerboy | attacked | 979 | 60% (56–65) n=453 | 1080 → 936 | 13% | 0 / 492 / 487 | 76% (70–80) n=258 | 67% (57–75) n=105 | 52% (46–58) n=265 |
| 6th Street Recruits | attacked | 918 | 53% (48–57) n=448 | 1082 → 845 | 22% | 120 / 313 / 485 | 79% (73–84) n=195 | 55% (47–62) n=165 | 40% (34–46) n=254 |
| Detonate | sold | 777 | 55% (51–59) n=609 | 1019 → 777 | 24% | 439 / 161 / 177 | 63% (58–69) n=297 | 47% (41–54) n=215 | 45% (38–53) n=176 |
| Animals Wrecker | played | 773 | 56% (52–60) n=598 | 1028 → 773 | 25% | 0 / 531 / 242 | 69% (63–75) n=234 | 55% (46–64) n=109 | 48% (42–53) n=336 |
| La Llorona: Ghost of the Past | played | 758 | 53% (49–57) n=589 | 2159 → 712 | 67% | 129 / 261 / 368 | 74% (68–79) n=231 | 46% (39–53) n=190 | 38% (32–44) n=239 |
| Meredith Stout: Stone Cold Corpo | played | 752 | 50% (46–54) n=586 | 2313 → 726 | 69% | 173 / 204 / 375 | 69% (63–75) n=202 | 45% (38–52) n=197 | 36% (30–42) n=266 |
| 6th Street Recruits | played | 750 | 52% (47–56) n=559 | 1552 → 726 | 53% | 340 / 177 / 233 | 61% (55–67) n=269 | 47% (40–53) n=234 | 36% (28–44) n=139 |
| Bonnie and Clyde | sold | 750 | 51% (47–55) n=581 | 2146 → 750 | 65% | 115 / 298 / 337 | 60% (54–66) n=254 | 53% (44–62) n=117 | 40% (34–45) n=290 |
| V: Streetkid | attacked | 742 | 43% (39–48) n=477 | 901 → 742 | 18% | 90 / 194 / 458 | 62% (55–67) n=252 | 57% (46–66) n=90 | 26% (21–32) n=224 |
| Zetatech Faceplate | sold | 724 | 53% (49–57) n=557 | 1364 → 724 | 47% | 266 / 268 / 190 | 63% (57–69) n=247 | 46% (39–53) n=179 | 44% (38–51) n=213 |
| V: Streetkid | called | 712 | 51% (47–55) n=712 | 712 → 712 | 0% | 272 / 250 / 190 | 63% (58–67) n=428 | 43% (35–52) n=120 | 26% (20–33) n=164 |
| Adam Smasher: Ender of Legends | called | 699 | 52% (49–56) n=699 | 699 → 699 | 0% | 255 / 238 / 206 | 63% (58–67) n=439 | 31% (23–40) n=111 | 38% (30–46) n=149 |
| Rockn' Rockerboy | played | 692 | 56% (52–60) n=551 | 1278 → 692 | 46% | 333 / 163 / 196 | 71% (65–76) n=281 | 48% (41–55) n=195 | 34% (27–42) n=156 |
| Mantis Blades | sold | 673 | 52% (47–56) n=546 | 911 → 673 | 26% | 405 / 116 / 152 | 62% (56–68) n=266 | 46% (40–53) n=210 | 38% (30–46) n=137 |

(37 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1723 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22898 | 8% | 0 / 1908 / 5822 / 8368 / 6618 / 182 |
| gig/steal | 5072 | 28% | 255 / 733 / 2169 / 1878 / 37 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3385 | 69% | 0 / 1963 / 1415 / 7 / 0 / 0 |
| unit/defeat | 1155 | 66% | 462 / 302 / 361 / 30 / 0 / 0 |
| mulligan | 968 | 24% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 915 | 70% | 432 / 247 / 195 / 39 / 2 / 0 |
| gigValue/adjust | 769 | 8% | 0 / 11 / 100 / 37 / 276 / 345 |
| unit/equip | 385 | 83% | 79 / 108 / 184 / 14 / 0 / 0 |
| unit/pump | 375 | 42% | 94 / 127 / 153 / 1 / 0 / 0 |
| unit/spend | 133 | 86% | 90 / 30 / 12 / 1 / 0 / 0 |
| unit/sacrifice | 101 | 88% | 68 / 26 / 7 / 0 / 0 / 0 |
| card/discard | 67 | 46% | 8 / 14 / 43 / 2 / 0 / 0 |
| card/defeatGear | 59 | 95% | 0 / 49 / 10 / 0 / 0 / 0 |
| card/defeat | 39 | 87% | 27 / 10 / 2 / 0 / 0 / 0 |
| yesno/draw | 16 | 100% | 0 / 16 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 6 | 50% | 0 / 6 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 3046 attacks. Reacted to 904 (deck won 45% (41–49) n=625): stole 336, stoleNothing 1, attackerGone 17, targetGone 511, bothGone 39. Let 2142 resolve (50% (47–54) n=731): stole 1486, stoleNothing 12, attackerGone 16, targetGone 540, bothGone 88. Choices: endReact 2352, call 532, block 482, ability 4, play 15.

## Running and Dancing — 968 games, 9% won, 41865 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Modded Kusanagi | played | 1240 | 7% (5–9) n=661 | 2231 → 1240 | 44% | 0 / 290 / 950 | 18% (13–25) n=158 | 18% (11–27) n=80 | 3% (2–4) n=579 |
| Psycho Squad | attacked | 1172 | 10% (8–13) n=553 | 1379 → 1068 | 23% | 142 / 552 / 478 | 20% (16–26) n=210 | 15% (10–21) n=160 | 5% (3–8) n=360 |
| Modded Kusanagi | attacked | 1161 | 7% (5–10) n=622 | 1208 → 1161 | 4% | 0 / 280 / 881 | 21% (15–28) n=164 | 13% (7–22) n=79 | 2% (1–4) n=527 |
| Dying Night: V's Pistol | sold | 1003 | 9% (7–11) n=710 | 1202 → 1003 | 17% | 554 / 209 / 240 | 13% (9–17) n=312 | 9% (6–13) n=264 | 4% (2–7) n=270 |
| Chrome Reverie | sold | 951 | 9% (7–11) n=684 | 1508 → 951 | 37% | 415 / 279 / 257 | 13% (9–16) n=350 | 8% (5–13) n=184 | 5% (3–8) n=280 |
| Psycho Squad | played | 932 | 9% (7–12) n=675 | 1351 → 929 | 31% | 507 / 253 / 172 | 13% (10–17) n=343 | 8% (6–12) n=277 | 3% (1–7) n=185 |
| Floor It | sold | 932 | 9% (7–11) n=671 | 1500 → 932 | 38% | 368 / 298 / 266 | 13% (9–17) n=298 | 9% (6–14) n=206 | 5% (3–8) n=298 |
| Evelyn Parker: Scheming Siren | played | 858 | 7% (6–10) n=626 | 1819 → 817 | 55% | 338 / 254 / 266 | 12% (9–16) n=333 | 5% (2–9) n=149 | 1% (0–3) n=239 |
| Mox Inciters | played | 854 | 9% (7–12) n=629 | 2310 → 798 | 65% | 162 / 391 / 301 | 15% (11–20) n=257 | 9% (6–14) n=188 | 4% (2–7) n=279 |
| Trust No One | sold | 833 | 9% (7–12) n=611 | 1372 → 833 | 39% | 286 / 300 / 247 | 16% (12–21) n=233 | 9% (6–14) n=212 | 4% (2–7) n=284 |
| Rita Wheeler: No Stupid Questions | played | 815 | 10% (8–13) n=611 | 2136 → 808 | 62% | 179 / 387 / 249 | 16% (11–21) n=219 | 10% (6–15) n=189 | 6% (4–9) n=298 |
| Evelyn Parker: Scheming Siren | attacked | 802 | 5% (3–7) n=433 | 1617 → 705 | 56% | 115 / 214 / 473 | 10% (6–16) n=153 | 5% (2–12) n=81 | 2% (1–4) n=320 |
| MT0D12 Flathead | sold | 765 | 10% (8–12) n=588 | 1616 → 765 | 53% | 245 / 222 / 298 | 16% (12–21) n=252 | 10% (6–16) n=150 | 4% (2–7) n=276 |
| Judy Álvarez: Braindance Maestro | called | 675 | 10% (8–12) n=675 | 675 → 675 | 0% | 251 / 263 / 161 | 15% (11–18) n=372 | 4% (2–9) n=122 | 4% (2–8) n=181 |
| Jackie Welles: Pour One Out For Me | called | 668 | 9% (7–11) n=668 | 668 → 668 | 0% | 252 / 251 / 165 | 13% (10–16) n=378 | 6% (3–12) n=114 | 2% (1–5) n=176 |

(25 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22265 | 11% | 0 / 1810 / 5429 / 9477 / 5389 / 160 |
| react | 3918 | 67% | 0 / 2440 / 1450 / 28 / 0 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 3104 | 15% | 0 / 93 / 1309 / 1190 / 445 / 67 |
| gig/steal | 3027 | 33% | 70 / 584 / 1041 / 1275 / 57 / 0 |
| card/discard | 1096 | 37% | 89 / 204 / 606 / 196 / 1 / 0 |
| mode/cardType | 1077 | 100% | 0 / 0 / 1077 / 0 / 0 / 0 |
| mulligan | 968 | 15% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/mustAttack | 795 | 54% | 216 / 283 / 287 / 9 / 0 / 0 |
| unit/pump | 314 | 55% | 52 / 116 / 140 / 6 / 0 / 0 |
| card/freePlay | 298 | 85% | 0 / 180 / 118 / 0 / 0 / 0 |
| unit/cantAttack | 260 | 50% | 46 / 100 / 112 / 2 / 0 / 0 |
| unit/weaken | 173 | 57% | 27 / 57 / 83 / 6 / 0 / 0 |
| yesno/addToHand | 140 | 100% | 0 / 140 / 0 / 0 / 0 / 0 |
| card/playFromTrash | 114 | 84% | 77 / 29 / 8 / 0 / 0 / 0 |
| unit/call | 105 | 100% | 0 / 43 / 62 / 0 / 0 / 0 |
| unit/bottomdeck | 99 | 71% | 59 / 11 / 26 / 3 / 0 / 0 |
| unit/equip | 98 | 82% | 34 / 14 / 33 / 17 / 0 / 0 |
| yesno/discardFor | 70 | 100% | 0 / 70 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 56 | 88% | 40 / 13 / 3 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 50% | 0 / 8 / 0 / 0 / 0 / 0 |
| yesno/draw | 8 | 100% | 0 / 8 / 0 / 0 / 0 / 0 |

Reaction windows: 3436 attacks. Reacted to 1111 (deck won 8% (7–11) n=695): stole 339, attackerGone 29, targetGone 684, bothGone 58, noneGone 1. Let 2325 resolve (8% (6–10) n=727): stole 1770, stoleNothing 10, attackerGone 4, targetGone 513, bothGone 28. Choices: block 697, endReact 2606, call 554, play 61.

## S1-01 Mutant (RRY) — 968 games, 54% won, 44279 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Animals Wrecker | attacked | 1314 | 65% (61–69) n=538 | 1265 → 1178 | 7% | 0 / 357 / 957 | 82% (76–86) n=237 | 82% (75–87) n=150 | 62% (57–67) n=411 |
| 6th Street Recruits | attacked | 1306 | 54% (50–58) n=577 | 1615 → 1177 | 27% | 152 / 428 / 726 | 74% (69–79) n=262 | 50% (44–57) n=202 | 51% (46–55) n=384 |
| Rockn' Rockerboy | attacked | 1025 | 62% (58–66) n=493 | 1185 → 959 | 19% | 0 / 488 / 537 | 79% (74–84) n=264 | 69% (60–77) n=107 | 54% (48–60) n=294 |
| Yorinobu Arasaka: Steel Dragon | attacked | 969 | 65% (60–69) n=510 | 990 → 881 | 11% | 0 / 0 / 969 | 89% (85–92) n=257 | 76% (67–83) n=104 | 52% (46–57) n=323 |
| Animals Wrecker | played | 932 | 56% (52–60) n=683 | 1353 → 932 | 31% | 0 / 620 / 312 | 68% (61–74) n=207 | 57% (48–66) n=114 | 51% (47–56) n=465 |
| Kerry Eurodyne: The Last Rockerboy | attacked | 919 | 55% (51–59) n=526 | 1435 → 851 | 41% | 24 / 166 / 729 | 78% (72–83) n=254 | 61% (51–70) n=105 | 41% (36–46) n=315 |
| 6th Street Recruits | played | 886 | 53% (49–57) n=636 | 1809 → 873 | 52% | 437 / 209 / 240 | 64% (58–69) n=287 | 44% (38–50) n=264 | 43% (37–50) n=208 |
| Yorinobu Arasaka: Steel Dragon | played | 879 | 56% (52–60) n=673 | 1087 → 879 | 19% | 0 / 418 / 461 | 72% (65–78) n=195 | 57% (46–67) n=84 | 50% (46–55) n=458 |
| Bonnie and Clyde | sold | 841 | 57% (53–61) n=623 | 2116 → 841 | 60% | 200 / 334 / 307 | 67% (61–73) n=240 | 59% (51–66) n=164 | 50% (45–56) n=315 |
| Dexter DeShawn: One Last Chance | attacked | 837 | 58% (53–63) n=451 | 1169 → 758 | 35% | 48 / 209 / 580 | 78% (71–83) n=192 | 71% (62–78) n=130 | 50% (44–56) n=284 |
| Dexter DeShawn: One Last Chance | played | 822 | 53% (49–57) n=600 | 2158 → 763 | 65% | 254 / 247 / 321 | 72% (66–77) n=248 | 41% (35–48) n=214 | 45% (38–51) n=229 |
| Rockn' Rockerboy | played | 794 | 56% (52–60) n=622 | 1492 → 794 | 47% | 379 / 152 / 263 | 69% (63–74) n=302 | 54% (47–61) n=197 | 40% (34–46) n=226 |
| Adam Smasher: Ender of Legends | called | 724 | 56% (53–60) n=724 | 724 → 724 | 0% | 327 / 142 / 255 | 69% (64–73) n=431 | 46% (38–54) n=143 | 31% (24–38) n=150 |
| Detonate | sold | 683 | 55% (51–59) n=556 | 889 → 683 | 23% | 373 / 163 / 147 | 64% (58–70) n=244 | 53% (46–60) n=185 | 41% (34–48) n=192 |
| Dexter DeShawn: Off the Grid | called | 676 | 54% (50–58) n=676 | 676 → 676 | 0% | 346 / 147 / 183 | 64% (59–68) n=408 | 36% (28–45) n=128 | 41% (34–50) n=140 |

(32 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24995 | 8% | 0 / 1734 / 6212 / 9131 / 7391 / 527 |
| gig/steal | 6043 | 25% | 219 / 689 / 2572 / 2543 / 20 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 2678 | 12% | 0 / 0 / 147 / 304 / 1550 / 677 |
| react | 1505 | 63% | 0 / 770 / 733 / 2 / 0 / 0 |
| unit/defeat | 1042 | 61% | 277 / 289 / 450 / 26 / 0 / 0 |
| mulligan | 968 | 18% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 864 | 74% | 0 / 864 / 0 / 0 / 0 / 0 |
| card/playFree | 839 | 65% | 0 / 211 / 550 / 78 / 0 / 0 |
| unit/pump | 833 | 53% | 261 / 234 / 308 / 30 / 0 / 0 |
| unit/equip | 279 | 83% | 41 / 80 / 113 / 45 / 0 / 0 |
| unit/sacrifice | 86 | 78% | 46 / 20 / 18 / 2 / 0 / 0 |
| card/discard | 72 | 47% | 17 / 12 / 39 / 4 / 0 / 0 |
| card/defeatGear | 68 | 81% | 0 / 66 / 2 / 0 / 0 / 0 |
| card/search | 58 | 69% | 24 / 24 / 10 / 0 / 0 / 0 |
| card/defeat | 36 | 97% | 30 / 6 / 0 / 0 / 0 / 0 |
| yesno/draw | 34 | 100% | 0 / 34 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 60% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 1443 attacks. Reacted to 556 (deck won 44% (40–49) n=495): stole 417, attackerGone 6, targetGone 116, bothGone 17. Let 887 resolve (49% (44–54) n=427): stole 652, stoleNothing 3, attackerGone 1, targetGone 218, bothGone 13. Choices: endReact 944, call 549, play 7, ability 5.

## S1-02 Mutant (RYY) — 968 games, 27% won, 42820 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Rockn' Rockerboy | attacked | 1313 | 35% (31–39) n=533 | 1345 → 1199 | 11% | 0 / 591 / 722 | 53% (47–59) n=248 | 50% (42–58) n=145 | 26% (21–30) n=359 |
| Dexter DeShawn: Off the Grid | ability | 1195 | 26% (23–29) n=720 | 3411 → 1195 | 65% | 58 / 199 / 938 | 49% (44–54) n=356 | 9% (5–14) n=158 | 8% (6–11) n=417 |
| 6th Street Recruits | attacked | 1183 | 29% (25–33) n=569 | 1330 → 1069 | 20% | 166 / 378 / 639 | 53% (46–59) n=205 | 36% (30–43) n=211 | 18% (14–23) n=341 |
| 6th Street Recruits | played | 984 | 27% (24–30) n=694 | 1718 → 963 | 44% | 383 / 299 / 302 | 35% (29–40) n=286 | 28% (23–33) n=276 | 18% (14–23) n=276 |
| Dexter DeShawn: One Last Chance | played | 965 | 28% (24–31) n=676 | 1727 → 901 | 48% | 278 / 394 / 293 | 39% (33–44) n=299 | 24% (19–30) n=240 | 17% (13–22) n=263 |
| Rockn' Rockerboy | played | 910 | 31% (27–34) n=655 | 1278 → 909 | 29% | 358 / 273 / 279 | 40% (35–45) n=313 | 30% (24–37) n=204 | 18% (14–23) n=267 |
| Minotaur | played | 907 | 27% (23–30) n=684 | 1335 → 907 | 32% | 0 / 280 / 627 | 51% (45–58) n=241 | 38% (28–47) n=96 | 11% (8–14) n=427 |
| Dexter DeShawn: One Last Chance | attacked | 852 | 29% (25–33) n=475 | 1162 → 770 | 34% | 41 / 253 / 558 | 54% (47–61) n=185 | 35% (27–44) n=121 | 17% (13–22) n=285 |
| Dexter DeShawn: Off the Grid | called | 796 | 26% (23–30) n=796 | 796 → 796 | 0% | 369 / 270 / 157 | 33% (28–37) n=455 | 20% (15–27) n=152 | 16% (12–22) n=189 |
| Viktor Vektor: Sit Down and Relax | called | 777 | 29% (26–32) n=777 | 777 → 777 | 0% | 357 / 249 / 171 | 36% (32–40) n=482 | 22% (16–30) n=125 | 12% (8–18) n=170 |
| River Ward: Detective on the Hunt | called | 756 | 28% (25–31) n=756 | 756 → 756 | 0% | 362 / 214 / 180 | 32% (28–36) n=455 | 23% (17–31) n=147 | 21% (15–28) n=154 |
| River Ward: Detective on the Hunt | ability | 751 | 24% (20–28) n=535 | 3233 → 751 | 77% | 46 / 151 / 554 | 45% (39–52) n=249 | 8% (4–15) n=107 | 7% (4–10) n=271 |
| Gilded Matón | played | 734 | 26% (23–30) n=554 | 2892 → 701 | 76% | 94 / 185 / 455 | 47% (40–54) n=209 | 18% (13–25) n=153 | 12% (9–17) n=265 |
| Minotaur | attacked | 686 | 32% (28–37) n=432 | 708 → 650 | 8% | 0 / 0 / 686 | 65% (57–72) n=158 | 55% (43–65) n=77 | 14% (10–18) n=273 |
| Cyberpsychosis | sold | 645 | 27% (23–31) n=542 | 1085 → 645 | 41% | 265 / 237 / 143 | 32% (26–38) n=225 | 27% (21–35) n=154 | 19% (15–25) n=222 |

(31 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24255 | 8% | 0 / 2104 / 6384 / 9760 / 5827 / 180 |
| gig/steal | 4386 | 26% | 179 / 614 / 1732 / 1833 / 28 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 3213 | 14% | 0 / 0 / 159 / 419 / 1980 / 655 |
| react | 2127 | 77% | 0 / 1448 / 679 / 0 / 0 / 0 |
| mulligan | 968 | 16% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 933 | 67% | 0 / 933 / 0 / 0 / 0 / 0 |
| unit/pump | 623 | 57% | 223 / 232 / 167 / 1 / 0 / 0 |
| unit/equip | 536 | 81% | 48 / 139 / 292 / 57 / 0 / 0 |
| unit/defeat | 386 | 77% | 202 / 87 / 69 / 28 / 0 / 0 |
| card/defeatGear | 371 | 57% | 0 / 293 / 76 / 2 / 0 / 0 |
| card/search | 325 | 90% | 40 / 259 / 26 / 0 / 0 / 0 |
| unit/sacrifice | 304 | 55% | 100 / 112 / 90 / 2 / 0 / 0 |
| card/playFree | 195 | 96% | 179 / 10 / 6 / 0 / 0 / 0 |
| card/trash | 172 | 51% | 0 / 172 / 0 / 0 / 0 / 0 |
| card/discard | 76 | 46% | 18 / 18 / 38 / 2 / 0 / 0 |
| yesno/draw | 70 | 100% | 0 / 70 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 4 | 75% | 0 / 4 / 0 / 0 / 0 / 0 |
| yesno/playFree | 4 | 100% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 2048 attacks. Reacted to 477 (deck won 18% (15–22) n=434): stole 351, stoleNothing 1, attackerGone 11, targetGone 91, bothGone 23. Let 1571 resolve (24% (20–27) n=586): stole 1170, stoleNothing 2, attackerGone 1, targetGone 365, bothGone 33. Choices: call 449, endReact 1637, ability 36, play 5.

## S1-03 Mutant (RBG) — 968 games, 39% won, 41352 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Nadia: Fighting Through Grief | attacked | 1213 | 40% (36–44) n=522 | 1257 → 1081 | 14% | 0 / 399 / 814 | 65% (59–71) n=219 | 53% (42–63) n=85 | 35% (30–39) n=420 |
| 6th Street Recruits | attacked | 1093 | 39% (35–43) n=526 | 1288 → 991 | 23% | 103 / 390 / 600 | 62% (56–68) n=237 | 35% (28–42) n=167 | 31% (26–36) n=304 |
| Psycho Squad | attacked | 1072 | 41% (37–46) n=529 | 1267 → 990 | 22% | 98 / 394 / 580 | 63% (57–69) n=246 | 39% (32–47) n=162 | 31% (26–37) n=296 |
| Wakako Okada: Peace and Harmony | ability | 936 | 34% (31–38) n=623 | 3316 → 936 | 72% | 12 / 270 / 654 | 55% (50–60) n=333 | 15% (10–21) n=143 | 15% (11–19) n=303 |
| Valentino Street Racer | played | 903 | 37% (34–41) n=664 | 2007 → 829 | 59% | 196 / 476 / 231 | 48% (43–54) n=292 | 28% (22–35) n=200 | 30% (25–36) n=258 |
| 6th Street Recruits | played | 890 | 37% (34–41) n=653 | 1851 → 880 | 52% | 344 / 306 / 240 | 55% (49–60) n=287 | 28% (22–34) n=230 | 23% (18–29) n=255 |
| Psycho Squad | played | 883 | 39% (35–43) n=657 | 1705 → 871 | 49% | 361 / 290 / 232 | 52% (47–58) n=305 | 25% (20–31) n=245 | 33% (27–39) n=217 |
| MaxTac AV | attacked | 875 | 47% (42–52) n=405 | 975 → 833 | 15% | 0 / 426 / 449 | 63% (57–69) n=238 | 57% (47–67) n=91 | 38% (32–44) n=223 |
| Nocturne OP55 N1 | sold | 810 | 41% (37–45) n=628 | 1542 → 810 | 47% | 314 / 332 / 164 | 55% (49–60) n=282 | 29% (23–36) n=178 | 38% (32–44) n=262 |
| Nadia: Fighting Through Grief | played | 807 | 40% (36–44) n=607 | 1354 → 807 | 40% | 0 / 517 / 290 | 55% (48–61) n=233 | 26% (19–35) n=108 | 35% (30–40) n=361 |
| Adam Smasher: Ender of Legends | called | 742 | 41% (38–45) n=742 | 742 → 742 | 0% | 339 / 277 / 126 | 48% (44–52) n=506 | 35% (26–45) n=92 | 22% (16–29) n=144 |
| Valentino Street Racer | attacked | 728 | 39% (34–43) n=461 | 1077 → 676 | 37% | 25 / 212 / 491 | 58% (51–64) n=206 | 39% (29–49) n=93 | 27% (21–32) n=248 |
| Saburo Arasaka: Stubborn Patriarch | called | 705 | 41% (37–44) n=705 | 705 → 705 | 0% | 361 / 242 / 102 | 48% (44–53) n=464 | 27% (20–36) n=114 | 24% (17–32) n=127 |
| Wakako Okada: Peace and Harmony | called | 684 | 40% (37–44) n=684 | 684 → 684 | 0% | 332 / 260 / 92 | 49% (44–53) n=453 | 24% (17–34) n=91 | 24% (17–31) n=140 |
| Placide: Voodoo Sentinel | played | 629 | 40% (36–45) n=545 | 807 → 629 | 22% | 0 / 0 / 629 | 65% (57–71) n=172 | 50% (39–61) n=76 | 27% (22–31) n=339 |

(32 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23132 | 7% | 0 / 1973 / 6946 / 9355 / 4739 / 119 |
| gig/steal | 5379 | 27% | 172 / 754 / 2249 / 2177 / 27 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 1281 | 51% | 0 / 728 / 553 / 0 / 0 / 0 |
| gigValue/adjust | 1169 | 7% | 0 / 0 / 5 / 86 / 677 / 401 |
| mode/mode | 994 | 80% | 0 / 898 / 96 / 0 / 0 / 0 |
| mulligan | 968 | 17% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/adrenaline | 703 | 61% | 346 / 218 / 139 / 0 / 0 / 0 |
| unit/weaken | 698 | 68% | 267 / 246 / 182 / 3 / 0 / 0 |
| gig/swapGive | 597 | 40% | 0 / 49 / 461 / 86 / 1 / 0 |
| gig/swapTake | 495 | 50% | 103 / 138 / 171 / 79 / 4 / 0 |
| unit/defeat | 458 | 36% | 26 / 90 / 307 / 35 / 0 / 0 |
| unit/bottomdeck | 408 | 51% | 103 / 111 / 190 / 4 / 0 / 0 |
| card/discard | 343 | 80% | 15 / 226 / 100 / 2 / 0 / 0 |
| unit/equip | 272 | 86% | 30 / 102 / 114 / 26 / 0 / 0 |
| unit/spend | 148 | 57% | 49 / 59 / 40 / 0 / 0 / 0 |
| unit/bottomdeckOwn | 137 | 67% | 56 / 49 / 32 / 0 / 0 / 0 |
| unit/sacrifice | 119 | 87% | 77 / 28 / 14 / 0 / 0 / 0 |
| unit/ready | 58 | 100% | 0 / 58 / 0 / 0 / 0 / 0 |
| yesno/draw | 53 | 100% | 0 / 53 / 0 / 0 / 0 / 0 |
| card/playFree | 34 | 94% | 0 / 24 / 10 / 0 / 0 / 0 |
| unit/pump | 22 | 68% | 4 / 9 / 9 / 0 / 0 / 0 |
| mode/foolOnTheHill | 6 | 50% | 0 / 6 / 0 / 0 / 0 / 0 |
| card/discardForNothing | 3 | 0% | 0 / 2 / 1 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 1270 attacks. Reacted to 622 (deck won 32% (29–36) n=534): stole 473, stoleNothing 6, attackerGone 23, targetGone 95, bothGone 25. Let 648 resolve (35% (30–40) n=360): stole 496, targetGone 143, bothGone 9. Choices: call 607, endReact 653, play 21.

## S1-04 Cross (RBG) — 968 games, 31% won, 46098 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Psycho Squad | attacked | 1236 | 33% (30–37) n=591 | 1457 → 1134 | 22% | 110 / 426 / 700 | 56% (50–61) n=275 | 27% (21–34) n=174 | 29% (24–34) n=353 |
| 6th Street Recruits | attacked | 1211 | 35% (31–39) n=566 | 1367 → 1099 | 20% | 110 / 442 / 659 | 54% (48–60) n=251 | 32% (25–39) n=176 | 29% (24–34) n=349 |
| Dexter DeShawn: Off the Grid | ability | 1163 | 28% (25–31) n=718 | 3429 → 1163 | 66% | 11 / 301 / 851 | 48% (43–53) n=382 | 9% (5–14) n=163 | 10% (7–13) n=387 |
| Wakako Okada: Peace and Harmony | ability | 1143 | 29% (25–32) n=700 | 3384 → 1143 | 66% | 4 / 289 / 850 | 47% (42–52) n=373 | 13% (8–19) n=142 | 9% (7–13) n=377 |
| MaxTac AV | attacked | 1005 | 38% (33–42) n=434 | 1093 → 958 | 12% | 0 / 492 / 513 | 53% (47–59) n=248 | 44% (35–53) n=109 | 30% (25–36) n=248 |
| Psycho Squad | played | 1000 | 32% (28–35) n=714 | 1803 → 985 | 45% | 383 / 307 / 310 | 44% (39–50) n=330 | 23% (18–28) n=261 | 23% (19–29) n=266 |
| Valentino Street Racer | played | 997 | 32% (29–36) n=698 | 1937 → 908 | 53% | 209 / 513 / 275 | 42% (37–47) n=310 | 21% (16–27) n=228 | 28% (22–33) n=258 |
| 6th Street Recruits | played | 991 | 32% (28–35) n=705 | 1883 → 969 | 49% | 342 / 331 / 318 | 46% (40–51) n=303 | 25% (20–31) n=248 | 24% (20–29) n=299 |
| Nadia: Fighting Through Grief | attacked | 965 | 34% (30–39) n=461 | 1056 → 915 | 13% | 0 / 310 / 655 | 60% (53–67) n=161 | 56% (45–67) n=75 | 30% (25–35) n=377 |
| Nocturne OP55 N1 | sold | 844 | 33% (29–36) n=636 | 1676 → 844 | 50% | 285 / 397 / 162 | 36% (31–42) n=289 | 28% (22–35) n=188 | 29% (24–35) n=254 |
| Valentino Street Racer | attacked | 829 | 36% (32–40) n=500 | 1193 → 762 | 36% | 19 / 257 / 553 | 55% (48–61) n=220 | 42% (34–51) n=124 | 25% (20–31) n=274 |
| Dexter DeShawn: Off the Grid | called | 765 | 33% (30–36) n=765 | 765 → 765 | 0% | 345 / 290 / 130 | 38% (33–42) n=451 | 25% (19–34) n=126 | 26% (20–33) n=188 |
| Placide: Voodoo Sentinel | played | 755 | 32% (29–36) n=617 | 856 → 755 | 12% | 0 / 0 / 755 | 61% (54–68) n=184 | 39% (29–51) n=71 | 18% (15–22) n=413 |
| Wakako Okada: Peace and Harmony | called | 733 | 32% (29–35) n=733 | 733 → 733 | 0% | 344 / 283 / 106 | 37% (33–41) n=465 | 24% (17–33) n=108 | 22% (16–29) n=160 |
| Saburo Arasaka: Stubborn Patriarch | called | 723 | 33% (29–36) n=723 | 723 → 723 | 0% | 335 / 260 / 128 | 39% (35–44) n=459 | 20% (13–28) n=107 | 23% (17–30) n=157 |

(30 more card uses in the JSON report.)

Legal but never taken: Synapse Burnout (played, legal in 478 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24918 | 8% | 0 / 2246 / 7129 / 9320 / 6017 / 206 |
| gig/steal | 4926 | 26% | 200 / 762 / 2115 / 1822 / 27 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 2577 | 6% | 0 / 0 / 4 / 154 / 1590 / 829 |
| mode/mode | 1996 | 76% | 0 / 1860 / 136 / 0 / 0 / 0 |
| react | 1317 | 56% | 0 / 798 / 519 / 0 / 0 / 0 |
| mulligan | 968 | 13% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/adrenaline | 820 | 63% | 407 / 257 / 155 / 1 / 0 / 0 |
| unit/weaken | 721 | 69% | 279 / 251 / 186 / 5 / 0 / 0 |
| unit/pump | 664 | 62% | 209 / 278 / 173 / 4 / 0 / 0 |
| gig/swapGive | 630 | 39% | 0 / 51 / 487 / 90 / 2 / 0 |
| unit/bottomdeck | 597 | 52% | 171 / 161 / 258 / 7 / 0 / 0 |
| gig/swapTake | 505 | 49% | 111 / 126 / 165 / 99 / 4 / 0 |
| card/discard | 456 | 76% | 13 / 274 / 167 / 2 / 0 / 0 |
| unit/equip | 353 | 84% | 33 / 96 / 178 / 46 / 0 / 0 |
| unit/bottomdeckOwn | 208 | 63% | 96 / 75 / 37 / 0 / 0 / 0 |
| unit/spend | 194 | 51% | 51 / 96 / 47 / 0 / 0 / 0 |
| unit/defeat | 103 | 57% | 10 / 7 / 56 / 30 / 0 / 0 |
| unit/sacrifice | 97 | 84% | 64 / 17 / 16 / 0 / 0 / 0 |
| gigValue/setGig | 67 | 1% | 0 / 0 / 1 / 6 / 10 / 50 |
| yesno/draw | 61 | 100% | 0 / 61 / 0 / 0 / 0 / 0 |
| card/playFree | 35 | 91% | 0 / 27 / 8 / 0 / 0 / 0 |
| card/discardForNothing | 5 | 0% | 0 / 4 / 1 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 60% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 1306 attacks. Reacted to 579 (deck won 23% (19–26) n=492): stole 435, stoleNothing 9, attackerGone 19, targetGone 83, bothGone 33. Let 727 resolve (30% (25–35) n=371): stole 571, stoleNothing 2, targetGone 149, bothGone 5. Choices: call 562, endReact 735, play 20.

## S1-05 Cross (RBB) — 968 games, 47% won, 40031 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Psycho Squad | attacked | 1155 | 48% (43–52) n=535 | 1314 → 1047 | 20% | 106 / 427 / 622 | 67% (61–72) n=294 | 53% (46–60) n=183 | 35% (30–41) n=279 |
| Alt Cunningham: Soulkiller Architect | ability | 1121 | 45% (41–48) n=713 | 2920 → 1121 | 62% | 5 / 217 / 899 | 61% (56–65) n=422 | 42% (35–51) n=146 | 16% (12–20) n=335 |
| 6th Street Recruits | attacked | 1012 | 46% (41–50) n=514 | 1217 → 938 | 23% | 107 / 381 / 524 | 65% (59–70) n=272 | 46% (39–54) n=158 | 34% (29–40) n=268 |
| V: Streetkid | attacked | 946 | 44% (40–48) n=625 | 1192 → 946 | 21% | 46 / 312 / 588 | 62% (57–67) n=357 | 48% (38–58) n=93 | 21% (17–26) n=261 |
| Jacked-In Voodoo Boy | played | 935 | 45% (42–49) n=672 | 1640 → 882 | 46% | 430 / 302 / 203 | 54% (49–58) n=424 | 36% (29–43) n=177 | 26% (20–34) n=150 |
| Psycho Squad | played | 888 | 45% (42–49) n=650 | 1613 → 881 | 45% | 343 / 323 / 222 | 55% (49–60) n=351 | 42% (36–49) n=235 | 28% (22–35) n=185 |
| 6th Street Recruits | played | 843 | 45% (41–49) n=648 | 1697 → 835 | 51% | 330 / 298 / 215 | 54% (48–59) n=347 | 39% (33–45) n=232 | 25% (19–32) n=167 |
| Trust No One | sold | 838 | 47% (43–51) n=631 | 1214 → 838 | 31% | 396 / 199 / 243 | 59% (53–64) n=286 | 44% (38–50) n=251 | 35% (28–42) n=193 |
| V: Streetkid | called | 737 | 47% (44–51) n=737 | 737 → 737 | 0% | 267 / 328 / 142 | 56% (52–61) n=497 | 33% (25–41) n=129 | 25% (18–34) n=111 |
| Alt Cunningham: Soulkiller Architect | called | 722 | 47% (43–50) n=722 | 722 → 722 | 0% | 235 / 337 / 150 | 52% (48–57) n=501 | 44% (35–53) n=111 | 25% (17–33) n=110 |
| Jackie Welles: Pour One Out For Me | called | 717 | 47% (44–51) n=717 | 717 → 717 | 0% | 219 / 364 / 134 | 55% (51–59) n=488 | 38% (30–46) n=125 | 22% (15–31) n=104 |
| V: Streetkid | Go Solo (self-paid 683) | 683 | 42% (39–46) n=683 | 1753 → 683 | 61% | 50 / 297 / 336 | 60% (55–66) n=321 | 34% (26–44) n=96 | 23% (19–29) n=266 |
| Johnny Silverhand: Never Stop Fighting | attacked | 678 | 57% (51–62) n=289 | 516 → 481 | 7% | 0 / 156 / 522 | 75% (68–81) n=176 | 68% (56–78) n=63 | 40% (32–48) n=136 |
| Jacked-In Voodoo Boy | attacked | 659 | 52% (47–57) n=370 | 596 → 546 | 8% | 93 / 176 / 390 | 65% (59–71) n=235 | 56% (46–66) n=89 | 28% (22–36) n=145 |
| Chrome Reverie | sold | 649 | 46% (42–50) n=555 | 934 → 649 | 31% | 330 / 150 / 169 | 56% (50–62) n=274 | 47% (40–54) n=189 | 28% (22–37) n=137 |

(33 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22327 | 7% | 0 / 2142 / 6330 / 9224 / 4525 / 106 |
| gig/steal | 4639 | 33% | 336 / 873 / 2073 / 1339 / 18 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 1931 | 19% | 0 / 57 / 443 / 609 / 465 / 357 |
| react | 1405 | 57% | 0 / 876 / 528 / 1 / 0 / 0 |
| unit/bottomdeck | 1398 | 78% | 932 / 239 / 224 / 3 / 0 / 0 |
| card/discard | 1037 | 68% | 200 / 544 / 289 / 4 / 0 / 0 |
| mulligan | 968 | 19% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 783 | 71% | 371 / 275 / 127 / 9 / 1 / 0 |
| card/playFromTrash | 684 | 64% | 260 / 228 / 187 / 9 / 0 / 0 |
| yesno/discardFor | 326 | 100% | 0 / 326 / 0 / 0 / 0 / 0 |
| unit/bottomdeckOwn | 146 | 71% | 54 / 50 / 42 / 0 / 0 / 0 |
| unit/weaken | 144 | 74% | 59 / 44 / 41 / 0 / 0 / 0 |
| mode/mode | 112 | 93% | 0 / 8 / 104 / 0 / 0 / 0 |
| unit/sacrifice | 94 | 90% | 67 / 21 / 5 / 1 / 0 / 0 |
| unit/cantAttack | 85 | 54% | 24 / 34 / 27 / 0 / 0 / 0 |
| yesno/draw | 40 | 100% | 0 / 40 / 0 / 0 / 0 / 0 |
| unit/call | 27 | 100% | 0 / 10 / 17 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 50% | 0 / 8 / 0 / 0 / 0 / 0 |
| card/discardForNothing | 4 | 0% | 0 / 2 / 2 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 1347 attacks. Reacted to 579 (deck won 40% (36–44) n=499): stole 404, stoleNothing 1, attackerGone 11, targetGone 141, bothGone 22. Let 768 resolve (41% (36–45) n=399): stole 531, stoleNothing 4, attackerGone 2, targetGone 208, bothGone 23. Choices: call 512, endReact 806, block 70, play 17.

## S1-06 Cross (BGY) — 968 games, 21% won, 43820 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Psycho Squad | attacked | 1454 | 26% (23–30) n=585 | 1628 → 1275 | 22% | 156 / 648 / 650 | 47% (41–54) n=212 | 28% (22–34) n=204 | 24% (20–28) n=428 |
| Psycho Squad | played | 1105 | 24% (21–27) n=738 | 1480 → 1093 | 26% | 584 / 291 / 230 | 35% (30–40) n=357 | 18% (14–23) n=280 | 17% (13–22) n=290 |
| Valentino Street Racer | played | 1090 | 21% (19–24) n=765 | 1832 → 1005 | 45% | 398 / 487 / 205 | 31% (26–37) n=305 | 15% (11–19) n=298 | 17% (13–22) n=295 |
| Alt Cunningham: Soulkiller Architect | ability | 930 | 21% (18–25) n=658 | 3498 → 927 | 73% | 12 / 260 / 658 | 46% (40–52) n=274 | 16% (11–24) n=123 | 7% (4–9) n=400 |
| Trauma Team Operatives | played | 922 | 21% (18–25) n=670 | 1550 → 906 | 42% | 10 / 550 / 362 | 39% (33–45) n=233 | 17% (11–25) n=114 | 15% (12–19) n=439 |
| Hanako Arasaka: Daughter of the Emperor | ability | 895 | 21% (18–25) n=633 | 3514 → 895 | 75% | 17 / 305 / 573 | 48% (41–54) n=230 | 17% (11–25) n=118 | 8% (6–11) n=407 |
| Placide: Voodoo Sentinel | played | 895 | 25% (22–28) n=697 | 953 → 895 | 6% | 0 / 0 / 895 | 63% (55–70) n=146 | 34% (24–46) n=68 | 16% (13–19) n=552 |
| Muamar Reyes: El Capitán | ability | 889 | 21% (18–24) n=627 | 3500 → 889 | 75% | 42 / 301 / 546 | 44% (38–50) n=265 | 8% (5–15) n=106 | 5% (3–8) n=366 |
| Valentino Street Racer | attacked | 884 | 24% (21–28) n=488 | 1333 → 771 | 42% | 86 / 340 / 458 | 46% (38–53) n=169 | 24% (18–32) n=137 | 19% (15–24) n=317 |
| Trauma Team Operatives | attacked | 803 | 25% (21–29) n=454 | 868 → 734 | 15% | 0 / 216 / 587 | 67% (58–75) n=110 | 44% (31–57) n=55 | 17% (14–21) n=365 |
| Muamar Reyes: El Capitán | called | 721 | 23% (20–26) n=721 | 721 → 721 | 0% | 456 / 208 / 57 | 29% (25–33) n=445 | 13% (9–20) n=143 | 14% (9–21) n=133 |
| Alt Cunningham: Soulkiller Architect | called | 714 | 22% (19–25) n=714 | 714 → 714 | 0% | 445 / 209 / 60 | 27% (23–32) n=419 | 13% (9–19) n=154 | 16% (11–22) n=141 |
| Hanako Arasaka: Daughter of the Emperor | called | 705 | 23% (20–26) n=705 | 705 → 705 | 0% | 446 / 199 / 60 | 28% (24–32) n=449 | 15% (10–22) n=136 | 13% (8–21) n=120 |
| The Heist | sold | 690 | 23% (20–27) n=582 | 932 → 690 | 26% | 338 / 180 / 172 | 33% (28–40) n=242 | 16% (11–22) n=188 | 19% (15–25) n=211 |
| Chrome Reverie | sold | 661 | 22% (19–26) n=532 | 1753 → 661 | 62% | 262 / 237 / 162 | 30% (24–36) n=226 | 20% (14–28) n=129 | 18% (13–23) n=245 |

(30 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23277 | 10% | 0 / 1471 / 5353 / 8737 / 7489 / 227 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3347 | 28% | 57 / 486 / 1276 / 1502 / 26 / 0 |
| react | 1661 | 46% | 0 / 903 / 752 / 6 / 0 / 0 |
| gigValue/adjust | 1320 | 9% | 0 / 41 / 99 / 197 / 777 / 206 |
| unit/bottomdeck | 1173 | 45% | 243 / 272 / 635 / 23 / 0 / 0 |
| mulligan | 968 | 29% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/muamarCall | 941 | 73% | 0 / 941 / 0 / 0 / 0 / 0 |
| card/discard | 931 | 65% | 13 / 421 / 481 / 16 / 0 / 0 |
| gig/swapGive | 895 | 45% | 60 / 141 / 480 / 212 / 2 / 0 |
| gig/swapTake | 895 | 28% | 33 / 79 / 365 / 405 / 13 / 0 |
| unit/adrenaline | 609 | 79% | 403 / 167 / 39 / 0 / 0 / 0 |
| unit/protect | 600 | 69% | 321 / 214 / 64 / 1 / 0 / 0 |
| card/playFromTrash | 599 | 64% | 249 / 157 / 179 / 14 / 0 / 0 |
| unit/spend | 588 | 52% | 158 / 228 / 198 / 4 / 0 / 0 |
| mode/mode | 422 | 100% | 0 / 0 / 422 / 0 / 0 / 0 |
| unit/cantAttack | 372 | 48% | 98 / 161 / 112 / 1 / 0 / 0 |
| unit/bottomdeckOwn | 311 | 83% | 190 / 89 / 32 / 0 / 0 / 0 |
| unit/stealMod | 279 | 62% | 35 / 111 / 132 / 1 / 0 / 0 |
| gigValue/setGig | 187 | 4% | 0 / 2 / 14 / 24 / 38 / 109 |
| unit/weaken | 160 | 57% | 29 / 60 / 69 / 2 / 0 / 0 |
| unit/call | 135 | 100% | 0 / 68 / 67 / 0 / 0 / 0 |
| unit/equip | 86 | 84% | 10 / 4 / 61 / 11 / 0 / 0 |
| unit/sacrifice | 84 | 88% | 56 / 19 / 9 / 0 / 0 / 0 |
| unit/ready | 78 | 100% | 0 / 78 / 0 / 0 / 0 / 0 |
| card/discardForNothing | 20 | 0% | 0 / 11 / 8 / 1 / 0 / 0 |
| yesno/draw | 7 | 100% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 1551 attacks. Reacted to 826 (deck won 17% (14–20) n=623): stole 458, stoleNothing 243, attackerGone 8, targetGone 74, bothGone 18, noneGone 25. Let 725 resolve (15% (12–19) n=373): stole 571, stoleNothing 3, targetGone 141, bothGone 10. Choices: endReact 759, play 350, call 552.

## S1-07 Explorer (RYY) — 968 games, 33% won, 43681 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Rockn' Rockerboy | attacked | 1649 | 39% (35–43) n=641 | 1641 → 1465 | 11% | 0 / 681 / 968 | 58% (53–64) n=337 | 47% (40–54) n=180 | 33% (28–37) n=415 |
| 6th Street Recruits | attacked | 1268 | 37% (33–41) n=621 | 1466 → 1164 | 21% | 155 / 408 / 705 | 58% (52–64) n=263 | 41% (35–48) n=209 | 30% (25–34) n=385 |
| 6th Street Recruits | played | 1138 | 34% (31–38) n=763 | 1794 → 1111 | 38% | 407 / 328 / 403 | 49% (44–55) n=327 | 27% (22–33) n=291 | 28% (23–33) n=331 |
| Rockn' Rockerboy | played | 1061 | 36% (33–40) n=724 | 1358 → 1061 | 22% | 401 / 313 / 347 | 51% (45–56) n=348 | 31% (25–37) n=236 | 24% (20–29) n=321 |
| Gilded Matón | played | 867 | 29% (25–32) n=645 | 2748 → 817 | 70% | 121 / 231 / 515 | 45% (39–51) n=264 | 16% (11–23) n=158 | 17% (13–22) n=303 |
| River Ward: Detective on the Hunt | ability | 836 | 32% (28–36) n=581 | 3308 → 836 | 75% | 55 / 181 / 600 | 53% (48–59) n=318 | 16% (10–24) n=108 | 11% (7–15) n=276 |
| Johnny Silverhand: Rocking Renegade | called | 798 | 34% (31–37) n=798 | 798 → 798 | 0% | 367 / 239 / 192 | 43% (38–47) n=510 | 20% (14–28) n=128 | 17% (12–23) n=160 |
| River Ward: Detective on the Hunt | called | 790 | 33% (30–36) n=790 | 790 → 790 | 0% | 369 / 254 / 167 | 39% (35–43) n=527 | 20% (14–28) n=126 | 22% (16–30) n=137 |
| Johnny Silverhand: Rocking Renegade | ability | 775 | 34% (30–38) n=554 | 2778 → 775 | 72% | 1 / 104 / 670 | 59% (53–65) n=259 | 11% (6–19) n=100 | 15% (11–19) n=281 |
| Kerry Eurodyne: Axe, Attitude, Audience | called | 771 | 35% (31–38) n=771 | 771 → 771 | 0% | 356 / 239 / 176 | 42% (38–47) n=493 | 21% (15–29) n=135 | 21% (15–28) n=143 |
| Dexter DeShawn: One Last Chance | played | 759 | 33% (30–37) n=612 | 1307 → 733 | 44% | 188 / 315 / 256 | 48% (42–55) n=240 | 23% (17–29) n=190 | 28% (22–33) n=258 |
| Viktor Vektor: You Might Feel a Little Pinch | played | 716 | 34% (30–38) n=604 | 1483 → 687 | 54% | 124 / 328 / 264 | 46% (40–52) n=256 | 22% (17–29) n=161 | 26% (21–32) n=236 |
| The Heist | sold | 716 | 33% (29–37) n=593 | 1058 → 716 | 32% | 303 / 206 / 207 | 45% (39–52) n=243 | 29% (23–36) n=184 | 22% (17–28) n=228 |
| Minotaur | played | 704 | 32% (28–35) n=586 | 1114 → 704 | 37% | 0 / 244 / 460 | 53% (46–60) n=194 | 35% (26–46) n=83 | 18% (15–22) n=358 |
| All is Lost | sold | 667 | 32% (29–36) n=538 | 848 → 667 | 21% | 314 / 165 / 188 | 43% (37–49) n=226 | 30% (24–37) n=197 | 20% (15–26) n=180 |

(30 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24912 | 8% | 0 / 1980 / 6426 / 9741 / 6508 / 257 |
| gig/steal | 4381 | 27% | 183 / 608 / 1870 / 1695 / 25 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| yesno/kerryReroll | 2724 | 54% | 0 / 2724 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 1860 | 13% | 0 / 12 / 198 / 277 / 959 / 414 |
| react | 1781 | 74% | 0 / 1145 / 636 / 0 / 0 / 0 |
| mulligan | 968 | 18% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/lagAttack | 775 | 92% | 157 / 241 / 357 / 20 / 0 / 0 |
| unit/equip | 576 | 77% | 27 / 132 / 346 / 71 / 0 / 0 |
| unit/defeat | 562 | 67% | 189 / 83 / 206 / 84 / 0 / 0 |
| unit/sacrifice | 394 | 60% | 147 / 146 / 99 / 2 / 0 / 0 |
| card/defeatGear | 265 | 60% | 0 / 220 / 45 / 0 / 0 / 0 |
| card/playFree | 188 | 95% | 165 / 12 / 8 / 3 / 0 / 0 |
| card/trash | 181 | 48% | 0 / 181 / 0 / 0 / 0 / 0 |
| card/discard | 82 | 43% | 16 / 13 / 53 / 0 / 0 / 0 |
| yesno/draw | 75 | 100% | 0 / 75 / 0 / 0 / 0 / 0 |
| card/search | 60 | 75% | 39 / 19 / 2 / 0 / 0 / 0 |
| unit/pump | 10 | 90% | 9 / 0 / 1 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 57% | 0 / 7 / 0 / 0 / 0 / 0 |
| yesno/playFree | 7 | 100% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 1721 attacks. Reacted to 449 (deck won 25% (21–30) n=412): stole 364, stoleNothing 1, attackerGone 4, targetGone 69, bothGone 11. Let 1272 resolve (27% (23–31) n=532): stole 927, stoleNothing 7, attackerGone 3, targetGone 303, bothGone 32. Choices: call 430, endReact 1325, play 9, ability 17.

## S1-08 Explorer (BGG) — 968 games, 41% won, 40838 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1283 | 45% (41–49) n=560 | 1490 → 1174 | 21% | 104 / 482 / 697 | 66% (60–71) n=256 | 48% (41–55) n=194 | 38% (33–43) n=328 |
| Nadia: Fighting Through Grief | attacked | 1236 | 40% (36–44) n=538 | 1251 → 1117 | 11% | 0 / 393 / 843 | 71% (64–76) n=208 | 66% (55–75) n=90 | 34% (29–38) n=435 |
| Psycho Squad | attacked | 1128 | 44% (40–49) n=521 | 1295 → 1045 | 19% | 90 / 416 / 622 | 63% (57–69) n=241 | 45% (37–52) n=175 | 37% (32–42) n=305 |
| Pepe Najarro: Working Doubles | played | 930 | 44% (40–48) n=684 | 1796 → 913 | 49% | 402 / 227 / 301 | 54% (49–60) n=331 | 40% (35–46) n=272 | 30% (25–37) n=214 |
| Valentino Street Racer | played | 886 | 42% (38–46) n=647 | 1993 → 803 | 60% | 181 / 383 / 322 | 55% (49–61) n=298 | 29% (23–36) n=176 | 34% (29–40) n=250 |
| Hanako Arasaka: Daughter of the Emperor | ability | 874 | 38% (34–42) n=574 | 3341 → 874 | 74% | 14 / 186 / 674 | 59% (53–64) n=305 | 22% (16–30) n=125 | 17% (13–22) n=305 |
| Judy Álvarez: Braindance Maestro | ability | 874 | 38% (34–41) n=605 | 3348 → 874 | 74% | 18 / 182 / 674 | 60% (55–65) n=327 | 23% (16–31) n=115 | 18% (14–23) n=302 |
| Psycho Squad | played | 867 | 43% (40–47) n=653 | 1831 → 851 | 54% | 354 / 222 / 291 | 53% (48–59) n=314 | 40% (34–46) n=231 | 29% (23–35) n=208 |
| MaxTac AV | attacked | 815 | 49% (44–54) n=355 | 885 → 781 | 12% | 0 / 356 / 459 | 61% (54–67) n=202 | 62% (52–71) n=98 | 44% (37–51) n=203 |
| Nadia: Fighting Through Grief | played | 798 | 40% (37–44) n=630 | 1453 → 798 | 45% | 0 / 464 / 334 | 53% (46–59) n=238 | 36% (27–46) n=98 | 35% (30–39) n=379 |
| Valentino Street Racer | attacked | 795 | 45% (40–49) n=472 | 1060 → 727 | 31% | 28 / 220 / 547 | 69% (63–75) n=225 | 49% (40–58) n=118 | 27% (22–33) n=244 |
| Judy Álvarez: Braindance Maestro | called | 773 | 41% (38–45) n=773 | 773 → 773 | 0% | 421 / 236 / 116 | 46% (42–50) n=527 | 27% (20–35) n=123 | 35% (27–44) n=123 |
| Saburo Arasaka: Stubborn Patriarch | called | 766 | 41% (37–44) n=766 | 766 → 766 | 0% | 400 / 233 / 133 | 47% (43–51) n=510 | 28% (21–36) n=128 | 30% (22–38) n=128 |
| Hanako Arasaka: Daughter of the Emperor | called | 751 | 43% (39–46) n=751 | 751 → 751 | 0% | 397 / 217 / 137 | 48% (44–52) n=533 | 31% (23–40) n=109 | 28% (21–38) n=109 |
| Placide: Voodoo Sentinel | played | 734 | 43% (39–47) n=592 | 890 → 734 | 18% | 0 / 0 / 734 | 71% (64–77) n=200 | 62% (52–71) n=92 | 24% (19–28) n=361 |

(33 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23681 | 7% | 0 / 2030 / 6902 / 9864 / 4743 / 142 |
| gig/steal | 4781 | 31% | 222 / 654 / 2098 / 1785 / 22 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/swapGive | 1408 | 39% | 25 / 116 / 778 / 481 / 8 / 0 |
| gig/swapTake | 1316 | 36% | 124 / 191 / 530 / 461 / 10 / 0 |
| react | 1265 | 55% | 0 / 852 / 412 / 1 / 0 / 0 |
| mulligan | 968 | 27% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/discard | 695 | 66% | 76 / 349 / 259 / 11 / 0 / 0 |
| unit/adrenaline | 695 | 57% | 334 / 244 / 116 / 1 / 0 / 0 |
| unit/defeat | 627 | 60% | 233 / 162 / 226 / 6 / 0 / 0 |
| unit/equip | 434 | 85% | 99 / 57 / 231 / 47 / 0 / 0 |
| yesno/addToHand | 363 | 100% | 0 / 363 / 0 / 0 / 0 / 0 |
| unit/bottomdeck | 325 | 48% | 75 / 94 / 154 / 2 / 0 / 0 |
| unit/sacrifice | 99 | 90% | 73 / 17 / 9 / 0 / 0 / 0 |
| unit/spend | 95 | 56% | 37 / 38 / 20 / 0 / 0 / 0 |
| unit/pump | 57 | 61% | 15 / 22 / 18 / 2 / 0 / 0 |
| mode/mode | 46 | 100% | 0 / 0 / 46 / 0 / 0 / 0 |
| card/playFree | 35 | 97% | 0 / 25 / 10 / 0 / 0 / 0 |
| unit/stealMod | 28 | 68% | 3 / 11 / 14 / 0 / 0 / 0 |
| unit/bottomdeckOwn | 25 | 80% | 16 / 7 / 2 / 0 / 0 / 0 |
| yesno/draw | 13 | 100% | 0 / 13 / 0 / 0 / 0 / 0 |
| card/discardForNothing | 8 | 0% | 0 / 6 / 2 / 0 / 0 / 0 |
| mode/foolOnTheHill | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 1207 attacks. Reacted to 530 (deck won 33% (29–38) n=461): fizzled 31, stole 327, stoleNothing 26, attackerGone 4, targetGone 125, bothGone 17. Let 677 resolve (37% (33–42) n=364): stole 508, stoleNothing 5, attackerGone 1, targetGone 138, bothGone 25. Choices: endReact 695, block 74, call 435, ability 34, play 27.

## S2-01 Mutant (RYY) — 968 games, 33% won, 44089 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Rockn' Rockerboy | attacked | 1489 | 39% (35–43) n=572 | 1501 → 1328 | 12% | 0 / 646 / 843 | 57% (51–62) n=301 | 56% (48–63) n=153 | 33% (28–38) n=364 |
| 6th Street Recruits | attacked | 1308 | 38% (34–42) n=600 | 1426 → 1181 | 17% | 149 / 410 / 749 | 58% (52–64) n=273 | 44% (38–51) n=230 | 29% (24–34) n=332 |
| Rockn' Rockerboy | played | 1087 | 34% (31–37) n=751 | 1520 → 1087 | 28% | 366 / 326 / 395 | 48% (42–53) n=340 | 37% (32–44) n=243 | 17% (13–21) n=339 |
| 6th Street Recruits | played | 1083 | 34% (31–38) n=748 | 1893 → 1057 | 44% | 384 / 344 / 355 | 43% (37–48) n=322 | 33% (28–39) n=282 | 25% (20–30) n=304 |
| Dexter DeShawn: One Last Chance | played | 1058 | 33% (30–37) n=727 | 1986 → 975 | 51% | 269 / 450 / 339 | 46% (40–51) n=320 | 26% (21–32) n=263 | 27% (23–33) n=293 |
| Dexter DeShawn: Off the Grid | ability | 1056 | 31% (28–35) n=665 | 3364 → 1056 | 69% | 34 / 172 / 850 | 52% (47–57) n=372 | 16% (11–24) n=128 | 10% (7–13) n=321 |
| Rogue Amendiares: Preem Solo | attacked | 1040 | 33% (30–37) n=724 | 1123 → 1040 | 7% | 0 / 219 / 821 | 57% (51–63) n=266 | 55% (46–64) n=115 | 21% (17–25) n=451 |
| Dexter DeShawn: One Last Chance | attacked | 936 | 35% (31–40) n=517 | 1269 → 832 | 34% | 63 / 285 / 588 | 53% (47–60) n=214 | 46% (38–54) n=147 | 28% (23–33) n=303 |
| Rogue Amendiares: Preem Solo | Go Solo (self-paid 762) | 762 | 32% (29–35) n=762 | 1555 → 762 | 51% | 0 / 239 / 523 | 53% (47–60) n=220 | 42% (31–54) n=69 | 21% (17–25) n=473 |
| Rogue Amendiares: Preem Solo | called | 738 | 33% (30–37) n=738 | 772 → 738 | 4% | 384 / 203 / 151 | 38% (34–43) n=460 | 28% (21–36) n=143 | 21% (15–29) n=135 |
| Detonate | sold | 727 | 33% (30–37) n=603 | 991 → 727 | 27% | 368 / 171 / 188 | 40% (35–46) n=260 | 33% (27–40) n=212 | 25% (19–31) n=186 |
| Dexter DeShawn: Off the Grid | called | 723 | 34% (31–37) n=723 | 743 → 723 | 3% | 340 / 213 / 170 | 40% (36–45) n=451 | 23% (17–31) n=125 | 23% (17–31) n=147 |
| Cyberpsychosis | sold | 697 | 32% (29–36) n=577 | 1358 → 697 | 49% | 206 / 279 / 212 | 38% (32–44) n=257 | 36% (29–44) n=145 | 24% (19–29) n=241 |
| Dum Dum: Maelstrom Triggerman | called | 681 | 32% (29–36) n=681 | 698 → 681 | 2% | 328 / 206 / 147 | 39% (34–43) n=431 | 26% (19–34) n=135 | 15% (9–22) n=115 |
| Over the Edge | sold | 667 | 36% (32–40) n=529 | 3021 → 667 | 78% | 58 / 264 / 345 | 50% (43–57) n=192 | 41% (32–51) n=95 | 25% (20–30) n=295 |

(36 more card uses in the JSON report.)

Legal but never taken: Rogue Amendiares: Preem Solo (Legend play, legal in 1556 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 25496 | 7% | 0 / 1760 / 6162 / 9074 / 8100 / 400 |
| gig/steal | 4826 | 27% | 245 / 723 / 1927 / 1913 / 18 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 3687 | 11% | 0 / 11 / 292 / 543 / 2048 / 793 |
| react | 1526 | 66% | 0 / 853 / 673 / 0 / 0 / 0 |
| mulligan | 968 | 17% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 929 | 66% | 0 / 929 / 0 / 0 / 0 / 0 |
| unit/pump | 811 | 55% | 257 / 264 / 279 / 11 / 0 / 0 |
| unit/equip | 618 | 85% | 85 / 131 / 350 / 52 / 0 / 0 |
| unit/sacrifice | 365 | 58% | 118 / 137 / 109 / 1 / 0 / 0 |
| unit/defeat | 324 | 57% | 46 / 42 / 155 / 81 / 0 / 0 |
| card/defeatGear | 235 | 71% | 0 / 187 / 48 / 0 / 0 / 0 |
| card/discard | 208 | 70% | 8 / 104 / 91 / 5 / 0 / 0 |
| unit/call | 130 | 100% | 0 / 81 / 49 / 0 / 0 / 0 |
| yesno/draw | 33 | 100% | 0 / 33 / 0 / 0 / 0 / 0 |
| card/playFree | 31 | 100% | 31 / 0 / 0 / 0 / 0 / 0 |
| card/defeat | 15 | 100% | 13 / 1 / 1 / 0 / 0 / 0 |
| mode/foolOnTheHill | 11 | 45% | 0 / 11 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 4 | 0% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 1477 attacks. Reacted to 513 (deck won 27% (23–31) n=455): stole 390, stoleNothing 3, attackerGone 7, targetGone 92, bothGone 21. Let 964 resolve (33% (28–37) n=426): stole 713, stoleNothing 13, attackerGone 7, targetGone 212, bothGone 19. Choices: call 494, endReact 1009, play 18, ability 5.

## S2-02 Mutant (RGG) — 968 games, 51% won, 39463 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Jackie Welles: Mama's Favorite | attacked | 1309 | 49% (45–52) n=667 | 1422 → 1309 | 8% | 0 / 549 / 760 | 59% (54–64) n=404 | 54% (46–62) n=145 | 44% (38–49) n=344 |
| 6th Street Recruits | attacked | 1142 | 51% (47–55) n=538 | 1330 → 1063 | 20% | 107 / 429 / 606 | 62% (57–68) n=277 | 54% (46–61) n=177 | 44% (39–49) n=312 |
| Pepe Najarro: Working Doubles | attacked | 1140 | 49% (45–53) n=531 | 1339 → 1060 | 21% | 98 / 421 / 621 | 64% (58–69) n=283 | 49% (41–56) n=177 | 44% (38–49) n=296 |
| Nadia: Fighting Through Grief | attacked | 1107 | 47% (43–51) n=489 | 1106 → 1011 | 9% | 0 / 275 / 832 | 71% (65–77) n=210 | 66% (56–75) n=89 | 41% (36–46) n=382 |
| 6th Street Recruits | played | 851 | 49% (45–53) n=636 | 1820 → 848 | 53% | 385 / 219 / 247 | 55% (49–60) n=292 | 48% (42–54) n=257 | 35% (29–42) n=194 |
| MaxTac AV | attacked | 837 | 59% (54–64) n=387 | 926 → 803 | 13% | 0 / 390 / 447 | 69% (63–75) n=253 | 69% (59–78) n=94 | 55% (48–62) n=186 |
| Pepe Najarro: Working Doubles | played | 829 | 48% (44–52) n=630 | 1842 → 823 | 55% | 391 / 192 / 246 | 57% (51–62) n=289 | 43% (37–49) n=265 | 37% (31–45) n=179 |
| Valentino Street Racer | attacked | 829 | 52% (47–57) n=441 | 1044 → 737 | 29% | 33 / 207 / 589 | 66% (60–71) n=256 | 51% (42–60) n=119 | 40% (34–47) n=207 |
| Valentino Street Racer | played | 824 | 50% (46–54) n=611 | 2251 → 750 | 67% | 199 / 270 / 355 | 57% (51–62) n=302 | 45% (39–52) n=196 | 41% (34–48) n=190 |
| Adam Smasher: Ender of Legends | called | 791 | 51% (47–54) n=791 | 791 → 791 | 0% | 399 / 221 / 171 | 55% (51–59) n=575 | 45% (36–54) n=121 | 31% (22–40) n=95 |
| Memory Relapse | sold | 786 | 53% (49–57) n=610 | 2019 → 786 | 61% | 177 / 337 / 272 | 58% (52–64) n=265 | 51% (44–59) n=162 | 48% (42–54) n=261 |
| Jackie Welles: Mama's Favorite | called | 771 | 52% (48–55) n=771 | 771 → 771 | 0% | 367 / 266 / 138 | 55% (51–59) n=549 | 44% (36–53) n=117 | 40% (31–50) n=105 |
| Saburo Arasaka: Stubborn Patriarch | called | 769 | 52% (49–56) n=769 | 769 → 769 | 0% | 358 / 262 / 149 | 57% (53–61) n=572 | 43% (35–53) n=115 | 29% (21–40) n=82 |
| Nadia: Fighting Through Grief | played | 728 | 48% (44–52) n=573 | 1521 → 728 | 52% | 0 / 375 / 353 | 56% (50–62) n=235 | 48% (38–58) n=91 | 39% (34–45) n=326 |
| Jackie Welles: Mama's Favorite | Go Solo (self-paid 685) | 685 | 48% (44–52) n=685 | 1428 → 685 | 52% | 0 / 436 / 249 | 53% (47–59) n=261 | 47% (38–57) n=106 | 44% (39–50) n=318 |

(32 more card uses in the JSON report.)

Legal but never taken: Jackie Welles: Mama's Favorite (Legend play, legal in 1429 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22684 | 5% | 0 / 2248 / 6941 / 9513 / 3880 / 102 |
| gig/steal | 5881 | 30% | 252 / 847 / 2819 / 1925 / 38 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| unit/ready | 1619 | 73% | 0 / 750 / 847 / 22 / 0 / 0 |
| mulligan | 968 | 23% | 0 / 968 / 0 / 0 / 0 / 0 |
| react | 900 | 58% | 0 / 531 / 369 / 0 / 0 / 0 |
| unit/defeat | 743 | 60% | 224 / 210 / 301 / 8 / 0 / 0 |
| unit/adrenaline | 611 | 54% | 283 / 229 / 99 / 0 / 0 / 0 |
| gig/swapGive | 543 | 38% | 0 / 36 / 399 / 108 / 0 / 0 |
| gig/swapTake | 443 | 51% | 89 / 127 / 143 / 82 / 2 / 0 |
| yesno/replaceDefeat | 433 | 6% | 0 / 433 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 271 | 3% | 0 / 0 / 0 / 1 / 19 / 251 |
| unit/spend | 130 | 58% | 48 / 53 / 29 / 0 / 0 / 0 |
| unit/equip | 105 | 74% | 4 / 28 / 65 / 8 / 0 / 0 |
| unit/sacrifice | 96 | 80% | 53 / 27 / 15 / 1 / 0 / 0 |
| card/discard | 62 | 42% | 13 / 12 / 37 / 0 / 0 / 0 |
| gigValue/setGig | 43 | 0% | 0 / 0 / 3 / 6 / 5 / 29 |
| yesno/draw | 29 | 100% | 0 / 29 / 0 / 0 / 0 / 0 |
| unit/pump | 14 | 43% | 1 / 6 / 7 / 0 / 0 / 0 |
| card/playFree | 8 | 88% | 0 / 5 / 3 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 20% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 897 attacks. Reacted to 378 (deck won 42% (37–47) n=346): stole 297, attackerGone 7, targetGone 63, bothGone 10, noneGone 1. Let 519 resolve (46% (41–52) n=288): stole 369, stoleNothing 3, targetGone 137, bothGone 10. Choices: endReact 519, call 368, play 13.

## S2-03 Cross (RGY) — 968 games, 46% won, 46018 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Rockn' Rockerboy | attacked | 1283 | 56% (51–60) n=542 | 1372 → 1163 | 15% | 0 / 604 / 679 | 65% (60–70) n=300 | 66% (57–75) n=101 | 56% (51–61) n=345 |
| 6th Street Recruits | attacked | 1243 | 47% (43–51) n=586 | 1423 → 1117 | 22% | 94 / 380 / 769 | 67% (61–72) n=266 | 44% (37–52) n=160 | 43% (38–48) n=373 |
| Corporate Surveillance | sold | 1112 | 45% (41–48) n=752 | 1455 → 1112 | 24% | 528 / 273 / 311 | 55% (49–60) n=335 | 38% (33–44) n=287 | 39% (34–45) n=315 |
| Viktor Vektor: You Might Feel a Little Pinch | attacked | 1039 | 48% (43–52) n=539 | 1376 → 896 | 35% | 22 / 309 / 708 | 68% (62–73) n=245 | 46% (38–56) n=114 | 38% (33–43) n=345 |
| Field Operator | attacked | 1021 | 46% (42–51) n=511 | 1228 → 884 | 28% | 15 / 252 / 754 | 72% (66–78) n=215 | 61% (52–70) n=101 | 38% (33–43) n=374 |
| 6th Street Recruits | played | 1001 | 45% (42–49) n=698 | 1886 → 973 | 48% | 332 / 353 / 316 | 57% (51–63) n=290 | 35% (30–42) n=248 | 40% (35–45) n=314 |
| Viktor Vektor: You Might Feel a Little Pinch | played | 1001 | 44% (40–48) n=698 | 2041 → 926 | 55% | 193 / 573 / 235 | 52% (46–57) n=308 | 40% (34–47) n=201 | 37% (32–43) n=322 |
| Rockn' Rockerboy | played | 953 | 50% (46–53) n=694 | 1519 → 953 | 37% | 431 / 260 / 262 | 64% (58–69) n=325 | 45% (39–51) n=241 | 39% (33–45) n=281 |
| Field Operator | played | 943 | 44% (40–48) n=650 | 2378 → 883 | 63% | 110 / 546 / 287 | 55% (49–61) n=279 | 37% (30–44) n=161 | 35% (30–40) n=315 |
| Shattered Memories | sold | 847 | 47% (44–51) n=642 | 2736 → 847 | 69% | 135 / 345 / 367 | 56% (50–63) n=216 | 53% (44–61) n=133 | 41% (36–46) n=387 |
| Pepe Najarro: Working Doubles | attacked | 796 | 49% (44–54) n=427 | 977 → 759 | 22% | 65 / 255 / 476 | 72% (65–78) n=187 | 49% (40–58) n=111 | 43% (37–49) n=256 |
| Adam Smasher: Ender of Legends | attacked | 788 | 55% (51–59) n=594 | 816 → 788 | 3% | 0 / 0 / 788 | 86% (80–90) n=167 | 82% (74–88) n=123 | 38% (34–43) n=391 |
| Adam Smasher: Ender of Legends | called | 741 | 46% (42–49) n=741 | 741 → 741 | 0% | 371 / 235 / 135 | 50% (46–55) n=479 | 38% (31–47) n=130 | 36% (29–45) n=132 |
| Saburo Arasaka: Stubborn Patriarch | called | 733 | 47% (43–50) n=733 | 733 → 733 | 0% | 357 / 250 / 126 | 53% (49–57) n=487 | 36% (28–45) n=130 | 33% (25–42) n=116 |
| Kerry Eurodyne: Axe, Attitude, Audience | called | 728 | 48% (44–51) n=728 | 728 → 728 | 0% | 385 / 232 / 111 | 54% (49–58) n=484 | 44% (36–52) n=134 | 25% (18–34) n=110 |

(27 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 25095 | 7% | 0 / 1601 / 6440 / 9457 / 7011 / 586 |
| gig/steal | 6582 | 27% | 218 / 776 / 2638 / 2879 / 71 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| yesno/kerryReroll | 2841 | 56% | 0 / 2841 / 0 / 0 / 0 / 0 |
| unit/ready | 2123 | 64% | 0 / 774 / 1269 / 80 / 0 / 0 |
| react | 1228 | 54% | 0 / 746 / 482 / 0 / 0 / 0 |
| mulligan | 968 | 6% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 765 | 39% | 28 / 112 / 504 / 120 / 1 / 0 |
| unit/adrenaline | 609 | 43% | 194 / 214 / 197 / 4 / 0 / 0 |
| card/search | 580 | 75% | 0 / 299 / 281 / 0 / 0 / 0 |
| gigValue/adjust | 519 | 9% | 0 / 17 / 73 / 3 / 70 / 356 |
| unit/spend | 329 | 51% | 70 / 126 / 130 / 3 / 0 / 0 |
| card/playFree | 116 | 76% | 0 / 58 / 58 / 0 / 0 / 0 |
| gigValue/setGig | 112 | 9% | 0 / 1 / 5 / 7 / 33 / 66 |
| card/discard | 80 | 48% | 12 / 19 / 42 / 7 / 0 / 0 |
| yesno/draw | 79 | 100% | 0 / 79 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 68 | 78% | 34 / 19 / 15 / 0 / 0 / 0 |
| unit/pump | 43 | 67% | 4 / 18 / 21 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 63% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 1214 attacks. Reacted to 564 (deck won 42% (38–47) n=505): stole 418, attackerGone 24, targetGone 91, bothGone 31. Let 650 resolve (43% (38–48) n=374): stole 436, targetGone 201, bothGone 13. Choices: call 528, endReact 658, play 42.

## S2-04 Cross (RRG) — 968 games, 50% won, 44666 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1450 | 52% (48–55) n=646 | 1745 → 1307 | 25% | 140 / 507 / 803 | 71% (66–76) n=337 | 52% (45–58) n=200 | 45% (40–50) n=413 |
| Animals Wrecker | attacked | 1231 | 62% (58–66) n=501 | 1145 → 1095 | 4% | 0 / 313 / 918 | 82% (76–87) n=213 | 73% (65–80) n=124 | 57% (52–62) n=389 |
| Dexter DeShawn: Off the Grid | ability | 1199 | 46% (42–49) n=726 | 3349 → 1199 | 64% | 29 / 202 / 968 | 69% (64–73) n=457 | 18% (12–26) n=127 | 17% (13–21) n=346 |
| V: Streetkid | attacked | 1154 | 45% (41–49) n=751 | 1425 → 1154 | 19% | 130 / 359 / 665 | 62% (57–67) n=435 | 51% (42–59) n=130 | 30% (26–36) n=335 |
| Pepe Najarro: Working Doubles | attacked | 954 | 54% (50–59) n=477 | 1208 → 905 | 25% | 81 / 354 / 519 | 75% (68–80) n=210 | 55% (47–63) n=146 | 49% (43–55) n=289 |
| Valentino Street Racer | played | 933 | 47% (43–51) n=677 | 2101 → 873 | 58% | 286 / 294 / 353 | 62% (57–67) n=316 | 36% (30–42) n=228 | 32% (27–39) n=237 |
| Valentino Street Racer | attacked | 931 | 47% (43–51) n=519 | 1266 → 830 | 34% | 44 / 292 / 595 | 71% (65–77) n=227 | 48% (40–57) n=133 | 33% (28–39) n=309 |
| Shattered Memories | sold | 919 | 48% (44–52) n=649 | 2608 → 919 | 65% | 153 / 365 / 401 | 57% (51–63) n=237 | 45% (38–53) n=150 | 43% (38–48) n=399 |
| 6th Street Recruits | played | 911 | 50% (46–54) n=664 | 1628 → 903 | 45% | 455 / 194 / 262 | 62% (56–67) n=316 | 45% (39–51) n=282 | 35% (29–42) n=192 |
| Animals Wrecker | played | 891 | 54% (50–57) n=659 | 1220 → 891 | 27% | 0 / 568 / 323 | 63% (57–69) n=253 | 53% (44–62) n=121 | 49% (44–54) n=390 |
| V: Streetkid | Go Solo (self-paid 813) | 813 | 44% (41–48) n=813 | 1793 → 813 | 55% | 147 / 230 / 436 | 59% (54–64) n=355 | 44% (36–53) n=117 | 29% (24–34) n=341 |
| Saburo Arasaka: Stubborn Patriarch | called | 769 | 52% (48–55) n=769 | 769 → 769 | 0% | 366 / 226 / 177 | 58% (54–63) n=481 | 43% (36–51) n=163 | 39% (31–48) n=125 |
| V: Streetkid | called | 751 | 49% (45–52) n=751 | 751 → 751 | 0% | 408 / 195 / 148 | 57% (53–62) n=458 | 35% (27–43) n=139 | 36% (29–44) n=154 |
| Memory Relapse | sold | 745 | 51% (47–55) n=565 | 2258 → 745 | 67% | 151 / 338 / 256 | 56% (50–62) n=232 | 54% (45–63) n=118 | 47% (42–53) n=312 |
| Dexter DeShawn: Off the Grid | called | 728 | 51% (47–54) n=728 | 728 → 728 | 0% | 351 / 225 / 152 | 61% (56–65) n=453 | 38% (30–47) n=131 | 30% (23–38) n=144 |

(30 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1793 turns), Appetite for Destruction (played, legal in 819 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 25302 | 8% | 0 / 2028 / 6670 / 8818 / 7469 / 317 |
| gig/steal | 5795 | 28% | 298 / 763 / 2508 / 2192 / 34 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 1717 | 10% | 0 / 10 / 103 / 109 / 919 / 576 |
| unit/defeat | 1231 | 69% | 447 / 359 / 347 / 78 / 0 / 0 |
| react | 1051 | 49% | 0 / 600 / 451 / 0 / 0 / 0 |
| mulligan | 968 | 20% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 917 | 62% | 0 / 917 / 0 / 0 / 0 / 0 |
| card/search | 795 | 75% | 363 / 291 / 139 / 2 / 0 / 0 |
| unit/adrenaline | 751 | 74% | 420 / 228 / 103 / 0 / 0 / 0 |
| card/playFree | 666 | 70% | 0 / 202 / 437 / 27 / 0 / 0 |
| unit/pump | 557 | 66% | 226 / 201 / 127 / 3 / 0 / 0 |
| unit/equip | 407 | 88% | 45 / 149 / 186 / 27 / 0 / 0 |
| unit/spend | 301 | 62% | 117 / 103 / 81 / 0 / 0 / 0 |
| unit/sacrifice | 92 | 76% | 52 / 20 / 19 / 1 / 0 / 0 |
| card/discard | 75 | 49% | 12 / 17 / 40 / 6 / 0 / 0 |
| yesno/draw | 72 | 100% | 0 / 72 / 0 / 0 / 0 / 0 |
| unit/ready | 67 | 100% | 0 / 67 / 0 / 0 / 0 / 0 |
| card/defeat | 19 | 95% | 15 / 4 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 71% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 4 | 0% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 1049 attacks. Reacted to 537 (deck won 41% (37–45) n=485): stole 425, stoleNothing 2, attackerGone 5, targetGone 92, bothGone 13. Let 512 resolve (41% (35–47) n=277): stole 383, targetGone 122, bothGone 7. Choices: endReact 514, call 532, play 5.

## S2-05 Counter (RRG) — 968 games, 57% won, 45171 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1513 | 62% (59–66) n=634 | 1788 → 1353 | 24% | 122 / 518 / 873 | 80% (75–84) n=307 | 61% (55–68) n=218 | 56% (52–61) n=434 |
| 6th Street Recruits | attacked | 1425 | 62% (58–66) n=617 | 1749 → 1279 | 27% | 123 / 467 / 835 | 85% (80–89) n=284 | 59% (52–65) n=211 | 57% (52–62) n=396 |
| Animals Wrecker | attacked | 1242 | 67% (63–71) n=527 | 1191 → 1126 | 5% | 0 / 365 / 877 | 87% (82–91) n=232 | 87% (80–91) n=136 | 62% (58–67) n=402 |
| Yorinobu Arasaka: Steel Dragon | attacked | 944 | 68% (64–72) n=484 | 938 → 849 | 9% | 0 / 0 / 944 | 93% (90–96) n=260 | 73% (61–82) n=73 | 56% (50–61) n=301 |
| Dexter DeShawn: Off the Grid | ability | 913 | 53% (49–57) n=636 | 3450 → 913 | 74% | 27 / 183 / 703 | 74% (69–78) n=372 | 27% (20–36) n=117 | 28% (23–34) n=289 |
| Animals Wrecker | played | 883 | 61% (58–65) n=672 | 1313 → 883 | 33% | 0 / 600 / 283 | 69% (63–75) n=208 | 60% (52–68) n=141 | 59% (55–64) n=419 |
| Valentino Street Racer | attacked | 866 | 55% (50–59) n=482 | 1233 → 778 | 37% | 28 / 250 / 588 | 81% (75–85) n=201 | 61% (52–69) n=135 | 43% (38–49) n=290 |
| Yorinobu Arasaka: Steel Dragon | played | 863 | 62% (58–65) n=647 | 1148 → 863 | 25% | 0 / 447 / 416 | 81% (75–86) n=196 | 67% (57–75) n=99 | 53% (49–58) n=422 |
| Pepe Najarro: Working Doubles | played | 833 | 60% (56–64) n=640 | 1660 → 824 | 50% | 480 / 177 / 176 | 74% (68–78) n=288 | 53% (47–59) n=251 | 48% (41–55) n=201 |
| Hanako Arasaka: Daughter of the Emperor | ability | 809 | 48% (44–52) n=566 | 3466 → 809 | 77% | 39 / 190 / 580 | 74% (68–79) n=264 | 26% (19–34) n=132 | 28% (23–33) n=306 |
| Over the Edge | sold | 798 | 58% (54–62) n=598 | 2404 → 798 | 67% | 143 / 319 / 336 | 77% (70–82) n=191 | 56% (48–64) n=146 | 49% (44–54) n=377 |
| Adam Smasher: Ender of Legends | called | 793 | 58% (55–62) n=793 | 793 → 793 | 0% | 484 / 145 / 164 | 67% (62–70) n=533 | 42% (34–50) n=138 | 40% (32–49) n=122 |
| 6th Street Recruits | played | 791 | 59% (55–62) n=605 | 1697 → 782 | 54% | 456 / 158 / 177 | 75% (69–80) n=248 | 50% (44–56) n=270 | 51% (43–58) n=188 |
| Dexter DeShawn: Off the Grid | called | 789 | 60% (56–63) n=789 | 789 → 789 | 0% | 423 / 189 / 177 | 68% (64–73) n=460 | 41% (33–49) n=130 | 51% (44–58) n=199 |
| Valentino Street Racer | played | 786 | 52% (48–56) n=586 | 2078 → 731 | 65% | 239 / 310 / 237 | 66% (59–71) n=241 | 37% (31–44) n=211 | 49% (42–55) n=216 |

(32 more card uses in the JSON report.)

Legal but never taken: Appetite for Destruction (played, legal in 790 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 25389 | 7% | 0 / 2084 / 6969 / 9154 / 6754 / 428 |
| gig/steal | 6034 | 25% | 167 / 659 / 2656 / 2525 / 27 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 1283 | 8% | 0 / 0 / 7 / 101 / 722 / 453 |
| unit/defeat | 1247 | 62% | 338 / 357 / 508 / 42 / 2 / 0 |
| mulligan | 968 | 18% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 938 | 71% | 0 / 938 / 0 / 0 / 0 / 0 |
| react | 828 | 44% | 0 / 476 / 352 / 0 / 0 / 0 |
| gig/swapGive | 809 | 47% | 46 / 130 / 373 / 257 / 3 / 0 |
| gig/swapTake | 809 | 27% | 46 / 72 / 373 / 317 / 1 / 0 |
| card/playFree | 789 | 74% | 0 / 284 / 485 / 20 / 0 / 0 |
| unit/pump | 737 | 63% | 295 / 228 / 199 / 15 / 0 / 0 |
| unit/adrenaline | 655 | 75% | 374 / 194 / 87 / 0 / 0 / 0 |
| unit/ready | 249 | 100% | 0 / 249 / 0 / 0 / 0 / 0 |
| unit/equip | 169 | 81% | 23 / 51 / 64 / 31 / 0 / 0 |
| unit/spend | 120 | 78% | 62 / 39 / 19 / 0 / 0 / 0 |
| unit/sacrifice | 98 | 84% | 68 / 16 / 14 / 0 / 0 / 0 |
| gigValue/setGig | 78 | 3% | 0 / 0 / 5 / 20 / 11 / 42 |
| card/discard | 53 | 57% | 16 / 20 / 15 / 2 / 0 / 0 |
| yesno/draw | 40 | 100% | 0 / 40 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 80% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 828 attacks. Reacted to 460 (deck won 44% (39–49) n=397): stole 353, stoleNothing 1, targetGone 87, bothGone 19. Let 368 resolve (43% (36–49) n=213): stole 282, stoleNothing 1, targetGone 79, bothGone 6. Choices: call 460, endReact 368.

## S2-06 Counter (RGG) — 968 games, 53% won, 40162 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1311 | 62% (58–66) n=548 | 1459 → 1213 | 17% | 124 / 554 / 633 | 81% (76–85) n=277 | 63% (56–70) n=199 | 56% (50–61) n=330 |
| Nadia: Fighting Through Grief | attacked | 1210 | 58% (54–62) n=512 | 1216 → 1121 | 8% | 0 / 463 / 747 | 87% (82–91) n=226 | 83% (73–89) n=86 | 50% (46–55) n=409 |
| Valentino Street Racer | attacked | 977 | 53% (49–57) n=509 | 1187 → 872 | 27% | 44 / 326 / 607 | 75% (69–80) n=233 | 51% (43–59) n=139 | 44% (38–49) n=296 |
| Hanako Arasaka: Daughter of the Emperor | ability | 919 | 47% (44–51) n=622 | 3443 → 919 | 73% | 12 / 310 / 597 | 73% (68–78) n=314 | 27% (20–35) n=130 | 25% (20–30) n=302 |
| Valentino Street Racer | played | 910 | 52% (48–55) n=649 | 2068 → 822 | 60% | 296 / 380 / 234 | 62% (57–68) n=319 | 39% (33–45) n=226 | 45% (38–52) n=205 |
| Pepe Najarro: Working Doubles | played | 896 | 57% (53–60) n=676 | 1656 → 879 | 47% | 505 / 182 / 209 | 70% (65–75) n=322 | 50% (44–56) n=289 | 46% (39–54) n=163 |
| 6th Street Recruits | attacked | 882 | 60% (56–65) n=412 | 1015 → 842 | 17% | 76 / 385 / 421 | 78% (72–83) n=202 | 61% (53–69) n=137 | 56% (50–63) n=225 |
| Adam Smasher: Ender of Legends | called | 799 | 54% (50–57) n=799 | 799 → 799 | 0% | 486 / 207 / 106 | 63% (59–67) n=548 | 30% (23–38) n=142 | 36% (27–45) n=109 |
| Adam Smasher: Ender of Legends | attacked | 798 | 65% (61–69) n=608 | 834 → 798 | 4% | 0 / 0 / 798 | 96% (92–98) n=211 | 88% (82–93) n=128 | 44% (39–49) n=358 |
| Saburo Arasaka: Stubborn Patriarch | called | 787 | 54% (51–58) n=787 | 787 → 787 | 0% | 466 / 240 / 81 | 62% (58–66) n=554 | 35% (28–44) n=136 | 39% (30–49) n=97 |
| Hanako Arasaka: Daughter of the Emperor | called | 766 | 56% (52–59) n=766 | 766 → 766 | 0% | 454 / 231 / 81 | 64% (60–68) n=536 | 35% (27–43) n=133 | 37% (28–47) n=97 |
| Nadia: Fighting Through Grief | played | 734 | 56% (52–60) n=575 | 1435 → 734 | 49% | 0 / 520 / 214 | 73% (67–79) n=208 | 49% (40–58) n=119 | 49% (43–54) n=328 |
| Corporate Surveillance | sold | 677 | 53% (49–58) n=550 | 783 → 677 | 14% | 343 / 149 / 185 | 63% (57–69) n=242 | 52% (45–59) n=207 | 42% (35–50) n=165 |
| Over the Edge | sold | 667 | 54% (50–58) n=526 | 2608 → 667 | 74% | 96 / 247 / 324 | 65% (58–71) n=202 | 56% (47–66) n=101 | 44% (39–50) n=297 |
| Memory Relapse | sold | 651 | 57% (53–61) n=532 | 2034 → 651 | 68% | 158 / 264 / 229 | 70% (63–76) n=191 | 51% (43–59) n=144 | 49% (43–55) n=250 |

(31 more card uses in the JSON report.)

Legal but never taken: Corporate Surveillance (played, legal in 724 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22216 | 6% | 0 / 2087 / 6488 / 8760 / 4770 / 111 |
| gig/steal | 5208 | 28% | 190 / 627 / 2255 / 2111 / 25 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| unit/defeat | 1657 | 56% | 470 / 514 / 651 / 22 / 0 / 0 |
| unit/ready | 1506 | 72% | 0 / 786 / 705 / 15 / 0 / 0 |
| mulligan | 968 | 27% | 0 / 968 / 0 / 0 / 0 / 0 |
| gig/swapGive | 919 | 39% | 35 / 135 / 440 / 304 / 5 / 0 |
| gig/swapTake | 919 | 30% | 32 / 101 / 486 / 297 / 3 / 0 |
| react | 846 | 47% | 0 / 520 / 326 / 0 / 0 / 0 |
| unit/adrenaline | 554 | 74% | 379 / 146 / 29 / 0 / 0 / 0 |
| unit/equip | 503 | 90% | 88 / 86 / 313 / 16 / 0 / 0 |
| gigValue/adjust | 313 | 6% | 0 / 5 / 58 / 9 / 33 / 208 |
| unit/spend | 253 | 60% | 123 / 87 / 42 / 1 / 0 / 0 |
| card/discard | 131 | 47% | 25 / 29 / 76 / 1 / 0 / 0 |
| unit/sacrifice | 117 | 92% | 88 / 23 / 6 / 0 / 0 / 0 |
| gigValue/setGig | 88 | 6% | 0 / 0 / 3 / 11 / 22 / 52 |
| yesno/draw | 63 | 100% | 0 / 63 / 0 / 0 / 0 / 0 |
| card/playFree | 23 | 100% | 0 / 14 / 9 / 0 / 0 / 0 |
| mode/rivalChoice | 5 | 0% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 1 | 100% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 827 attacks. Reacted to 437 (deck won 43% (38–48) n=378): fizzled 34, stole 325, targetGone 68, bothGone 10. Let 390 resolve (46% (39–52) n=221): stole 300, stoleNothing 2, targetGone 81, bothGone 7. Choices: call 411, endReact 397, ability 38.

## S2-07 Explorer (RRB) — 968 games, 46% won, 36981 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| V: Corporate Exile | attacked | 1322 | 45% (42–49) n=715 | 1544 → 1322 | 14% | 158 / 478 / 686 | 59% (55–64) n=417 | 59% (50–67) n=121 | 32% (28–38) n=334 |
| Psycho Squad | attacked | 1191 | 46% (42–50) n=552 | 1548 → 1078 | 30% | 106 / 419 / 666 | 70% (64–76) n=227 | 58% (50–65) n=182 | 34% (29–39) n=345 |
| 6th Street Recruits | attacked | 1086 | 49% (45–54) n=526 | 1458 → 993 | 32% | 100 / 373 / 613 | 75% (69–80) n=228 | 58% (50–65) n=180 | 39% (34–45) n=329 |
| Animals Wrecker | attacked | 1065 | 55% (51–59) n=478 | 1047 → 970 | 7% | 0 / 229 / 836 | 79% (73–84) n=193 | 77% (69–84) n=106 | 47% (42–52) n=342 |
| Johnny Silverhand: Never Stop Fighting | attacked | 966 | 54% (49–59) n=394 | 724 → 656 | 9% | 0 / 103 / 863 | 78% (72–83) n=212 | 66% (57–74) n=112 | 35% (29–42) n=199 |
| Unlikely Bond | sold | 861 | 47% (43–51) n=641 | 1983 → 861 | 57% | 211 / 368 / 282 | 54% (48–60) n=271 | 48% (41–55) n=169 | 40% (34–45) n=310 |
| Psycho Squad | played | 807 | 44% (40–48) n=612 | 1798 → 806 | 55% | 435 / 175 / 197 | 56% (50–62) n=281 | 41% (36–47) n=266 | 22% (16–29) n=148 |
| Animals Wrecker | played | 806 | 49% (45–53) n=619 | 1040 → 806 | 22% | 0 / 531 / 275 | 67% (61–73) n=232 | 60% (51–68) n=119 | 35% (30–40) n=346 |
| V: Corporate Exile | called | 788 | 47% (44–51) n=788 | 788 → 788 | 0% | 411 / 193 / 184 | 54% (50–58) n=528 | 43% (34–51) n=127 | 26% (19–34) n=133 |
| Adam Smasher: Ender of Legends | called | 769 | 47% (44–51) n=769 | 769 → 769 | 0% | 361 / 239 / 169 | 55% (51–59) n=544 | 41% (32–51) n=109 | 18% (12–26) n=116 |
| V: Corporate Exile | Go Solo (self-paid 751) | 751 | 44% (41–48) n=751 | 1249 → 751 | 40% | 163 / 300 / 288 | 52% (47–58) n=328 | 53% (43–63) n=96 | 34% (29–39) n=327 |
| 6th Street Recruits | played | 746 | 45% (41–49) n=595 | 1802 → 742 | 59% | 400 / 163 / 183 | 57% (51–63) n=252 | 42% (36–48) n=270 | 24% (18–32) n=145 |
| Johnny Silverhand: Rocking Renegade | called | 741 | 49% (45–53) n=741 | 741 → 741 | 0% | 334 / 249 / 158 | 56% (52–60) n=521 | 45% (36–54) n=110 | 21% (14–29) n=110 |
| Carnage at the Colosseum | sold | 645 | 45% (41–49) n=530 | 2336 → 645 | 72% | 38 / 283 / 324 | 59% (52–66) n=182 | 57% (47–66) n=98 | 32% (27–38) n=300 |
| Johnny Silverhand: Never Stop Fighting | played | 633 | 49% (45–53) n=507 | 1677 → 633 | 62% | 0 / 251 / 382 | 65% (59–72) n=202 | 53% (42–64) n=77 | 35% (30–41) n=288 |

(35 more card uses in the JSON report.)

Legal but never taken: Appetite for Destruction (played, legal in 578 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23237 | 7% | 0 / 2225 / 6551 / 9272 / 4969 / 220 |
| gig/steal | 5598 | 27% | 334 / 622 / 2361 / 2253 / 28 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| mulligan | 968 | 21% | 0 / 968 / 0 / 0 / 0 / 0 |
| react | 882 | 55% | 0 / 519 / 363 / 0 / 0 / 0 |
| unit/defeat | 605 | 70% | 240 / 193 / 155 / 17 / 0 / 0 |
| unit/lagAttack | 583 | 87% | 78 / 153 / 339 / 13 / 0 / 0 |
| card/playFree | 560 | 75% | 0 / 209 / 346 / 5 / 0 / 0 |
| gigValue/adjust | 302 | 7% | 0 / 17 / 44 / 9 / 32 / 200 |
| unit/sacrifice | 112 | 86% | 71 / 23 / 18 / 0 / 0 / 0 |
| card/discard | 65 | 52% | 14 / 19 / 29 / 3 / 0 / 0 |
| unit/pump | 52 | 79% | 37 / 6 / 9 / 0 / 0 / 0 |
| unit/bottomdeck | 43 | 86% | 32 / 7 / 4 / 0 / 0 / 0 |
| unit/bottomdeckOwn | 43 | 65% | 19 / 10 / 14 / 0 / 0 / 0 |
| mode/mode | 37 | 100% | 0 / 0 / 37 / 0 / 0 / 0 |
| yesno/draw | 11 | 100% | 0 / 11 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 6 | 100% | 0 / 6 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 4 | 0% | 0 / 4 / 0 / 0 / 0 / 0 |
| unit/equip | 1 | 0% | 0 / 0 / 1 / 0 / 0 / 0 |

Reaction windows: 882 attacks. Reacted to 401 (deck won 37% (32–42) n=354): stole 310, stoleNothing 1, targetGone 73, bothGone 17. Let 481 resolve (39% (34–45) n=274): stole 350, targetGone 127, bothGone 4. Choices: endReact 481, call 401.

## S2-08 Explorer (GGY) — 968 games, 48% won, 44822 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Rockn' Rockerboy | attacked | 1486 | 56% (52–61) n=534 | 1486 → 1349 | 9% | 0 / 637 / 849 | 73% (68–78) n=310 | 64% (56–71) n=156 | 51% (46–56) n=329 |
| Nadia: Fighting Through Grief | attacked | 1321 | 47% (42–51) n=541 | 1316 → 1197 | 9% | 0 / 416 / 905 | 77% (71–82) n=214 | 62% (52–71) n=95 | 41% (36–45) n=450 |
| Pepe Najarro: Working Doubles | attacked | 1225 | 52% (48–56) n=517 | 1389 → 1132 | 19% | 130 / 435 / 660 | 70% (64–75) n=263 | 50% (44–57) n=202 | 46% (41–52) n=292 |
| Valentino Street Racer | attacked | 987 | 50% (45–54) n=496 | 1223 → 900 | 26% | 47 / 238 / 702 | 71% (65–76) n=272 | 52% (44–60) n=149 | 33% (27–39) n=256 |
| Valentino Street Racer | played | 907 | 48% (44–52) n=646 | 2232 → 833 | 63% | 217 / 367 / 323 | 59% (53–64) n=285 | 41% (35–48) n=224 | 40% (34–47) n=233 |
| Rockn' Rockerboy | played | 885 | 52% (48–55) n=658 | 1284 → 885 | 31% | 409 / 225 / 251 | 66% (60–70) n=325 | 46% (40–52) n=229 | 33% (27–39) n=217 |
| Pepe Najarro: Working Doubles | played | 875 | 49% (45–53) n=648 | 1618 → 856 | 47% | 390 / 219 / 266 | 57% (51–62) n=294 | 43% (37–49) n=272 | 35% (28–42) n=190 |
| Memory Relapse | sold | 837 | 49% (45–53) n=643 | 2089 → 837 | 60% | 223 / 365 / 249 | 60% (54–66) n=264 | 41% (34–49) n=174 | 43% (38–49) n=299 |
| Nadia: Fighting Through Grief | played | 811 | 48% (44–52) n=618 | 1548 → 811 | 48% | 0 / 462 / 349 | 64% (58–70) n=233 | 41% (32–51) n=95 | 40% (35–45) n=378 |
| Padre: Man of the Cross | ability | 808 | 42% (38–46) n=541 | 3242 → 808 | 75% | 12 / 159 / 637 | 65% (60–70) n=317 | 20% (14–28) n=138 | 13% (9–18) n=221 |
| Muamar Reyes: El Capitán | called | 734 | 49% (46–53) n=734 | 744 → 734 | 1% | 378 / 232 / 124 | 56% (51–60) n=458 | 45% (37–52) n=166 | 29% (21–38) n=110 |
| Muamar Reyes: El Capitán | ability | 733 | 43% (39–48) n=507 | 3373 → 733 | 78% | 13 / 159 / 561 | 62% (56–67) n=307 | 24% (17–32) n=122 | 15% (10–20) n=199 |
| Goro Takemura: Vengeful Bodyguard | called | 724 | 48% (44–51) n=724 | 724 → 724 | 0% | 379 / 209 / 136 | 55% (51–60) n=446 | 33% (26–40) n=159 | 39% (31–48) n=119 |
| Saul Bright: Stormrider | played | 687 | 51% (47–56) n=554 | 771 → 687 | 11% | 0 / 0 / 687 | 76% (70–82) n=190 | 64% (53–74) n=73 | 36% (31–41) n=336 |
| Padre: Man of the Cross | called | 671 | 51% (47–54) n=671 | 689 → 671 | 3% | 351 / 216 / 104 | 56% (51–61) n=397 | 41% (33–49) n=150 | 45% (37–54) n=124 |

(36 more card uses in the JSON report.)

Legal but never taken: Cyberpsychosis (played, legal in 130 turns), Cyberpsychosis (reaction, legal in 8 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23764 | 6% | 0 / 1976 / 6571 / 9666 / 5332 / 219 |
| gig/steal | 5406 | 31% | 221 / 713 / 2392 / 2031 / 49 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| unit/ready | 1864 | 71% | 0 / 814 / 1030 / 20 / 0 / 0 |
| gigValue/adjust | 1457 | 11% | 0 / 1 / 82 / 190 / 872 / 312 |
| react | 1184 | 49% | 0 / 656 / 528 / 0 / 0 / 0 |
| mulligan | 968 | 32% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/muamarCall | 912 | 68% | 0 / 912 / 0 / 0 / 0 / 0 |
| mode/mode | 891 | 56% | 0 / 891 / 0 / 0 / 0 / 0 |
| gigValue/setGig | 794 | 8% | 1 / 5 / 8 / 59 / 199 / 522 |
| unit/defeat | 704 | 61% | 244 / 244 / 213 / 3 / 0 / 0 |
| unit/adrenaline | 656 | 51% | 284 / 257 / 115 / 0 / 0 / 0 |
| unit/spend | 639 | 79% | 378 / 189 / 72 / 0 / 0 / 0 |
| unit/protect | 580 | 58% | 236 / 208 / 134 / 2 / 0 / 0 |
| unit/blocker | 390 | 63% | 163 / 142 / 84 / 1 / 0 / 0 |
| unit/equip | 349 | 77% | 58 / 84 / 178 / 29 / 0 / 0 |
| card/discard | 172 | 43% | 23 / 34 / 106 / 9 / 0 / 0 |
| unit/sacrifice | 110 | 82% | 65 / 23 / 22 / 0 / 0 / 0 |
| unit/call | 67 | 85% | 0 / 44 / 23 / 0 / 0 / 0 |
| card/playFree | 23 | 83% | 0 / 17 / 6 / 0 / 0 / 0 |
| yesno/draw | 15 | 100% | 0 / 15 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 33% | 0 / 3 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 2 | 50% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 1091 attacks. Reacted to 547 (deck won 38% (34–43) n=463): fizzled 23, stole 388, stoleNothing 2, attackerGone 16, targetGone 77, bothGone 18, noneGone 23. Let 544 resolve (43% (38–49) n=292): stole 434, stoleNothing 1, targetGone 99, bothGone 10. Choices: call 495, endReact 577, ability 79, block 33.

## S3-02 Mutant (RGY) — 968 games, 40% won, 46960 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Jackie Welles: Mama's Favorite | attacked | 1290 | 39% (36–43) n=786 | 1470 → 1290 | 12% | 0 / 522 / 768 | 54% (49–59) n=416 | 39% (31–47) n=141 | 30% (26–35) n=388 |
| Pepe Najarro: Working Doubles | attacked | 1266 | 44% (40–48) n=573 | 1447 → 1170 | 19% | 105 / 453 / 708 | 61% (55–66) n=272 | 49% (42–56) n=185 | 36% (31–42) n=344 |
| 6th Street Recruits | attacked | 1199 | 42% (38–46) n=548 | 1438 → 1126 | 22% | 110 / 394 / 695 | 60% (54–66) n=264 | 43% (35–50) n=174 | 33% (28–39) n=330 |
| Dexter DeShawn: One Last Chance | attacked | 1192 | 45% (41–49) n=568 | 1398 → 1018 | 27% | 50 / 263 / 879 | 63% (58–69) n=282 | 56% (48–63) n=159 | 34% (29–39) n=339 |
| Dexter DeShawn: One Last Chance | played | 1074 | 41% (38–45) n=730 | 2263 → 972 | 57% | 224 / 485 / 365 | 52% (47–57) n=358 | 38% (31–44) n=208 | 31% (26–37) n=298 |
| MaxTac Suppression Team | attacked | 1063 | 45% (41–50) n=535 | 1178 → 998 | 15% | 0 / 325 / 738 | 64% (58–69) n=292 | 60% (51–68) n=120 | 34% (29–39) n=304 |
| Corporate Surveillance | sold | 1019 | 40% (36–43) n=727 | 1654 → 1019 | 38% | 361 / 348 / 310 | 49% (44–54) n=348 | 39% (33–46) n=225 | 32% (27–38) n=304 |
| Pepe Najarro: Working Doubles | played | 986 | 42% (38–45) n=706 | 2053 → 971 | 53% | 429 / 239 / 318 | 49% (44–55) n=335 | 39% (34–45) n=276 | 31% (25–37) n=247 |
| MaxTac Suppression Team | played | 951 | 41% (37–44) n=696 | 2256 → 950 | 58% | 153 / 385 / 413 | 56% (50–62) n=301 | 39% (32–46) n=184 | 28% (23–33) n=338 |
| 6th Street Recruits | played | 920 | 40% (36–43) n=694 | 1972 → 907 | 54% | 393 / 214 / 313 | 51% (46–57) n=320 | 33% (27–39) n=244 | 30% (25–36) n=240 |
| Dexter DeShawn: Off the Grid | ability | 872 | 38% (34–42) n=613 | 3320 → 872 | 74% | 9 / 202 / 661 | 58% (53–64) n=337 | 23% (16–31) n=117 | 13% (9–17) n=267 |
| Jackie Welles: Mama's Favorite | Go Solo (self-paid 828) | 828 | 38% (34–41) n=828 | 1360 → 828 | 39% | 0 / 491 / 337 | 48% (43–54) n=325 | 32% (24–41) n=104 | 31% (26–35) n=399 |
| Dexter DeShawn: Off the Grid | called | 763 | 40% (37–44) n=763 | 763 → 763 | 0% | 353 / 281 / 129 | 46% (41–50) n=466 | 32% (25–39) n=146 | 31% (24–39) n=151 |
| Jackie Welles: Mama's Favorite | called | 758 | 42% (38–45) n=758 | 758 → 758 | 0% | 316 / 315 / 127 | 48% (44–53) n=474 | 33% (25–42) n=117 | 28% (22–35) n=167 |
| Dum Dum: Maelstrom Triggerman | called | 722 | 42% (38–45) n=722 | 722 → 722 | 0% | 338 / 253 / 131 | 49% (45–54) n=452 | 37% (29–46) n=123 | 23% (17–31) n=147 |

(33 more card uses in the JSON report.)

Legal but never taken: Jackie Welles: Mama's Favorite (Legend play, legal in 1360 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 25849 | 8% | 0 / 1630 / 6147 / 9076 / 8398 / 598 |
| gig/steal | 5414 | 28% | 327 / 878 / 2179 / 1977 / 53 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 3726 | 9% | 0 / 3 / 168 / 399 / 2257 / 899 |
| unit/ready | 1633 | 70% | 0 / 637 / 940 / 56 / 0 / 0 |
| react | 1619 | 66% | 0 / 882 / 737 / 0 / 0 / 0 |
| mulligan | 968 | 16% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 924 | 75% | 0 / 924 / 0 / 0 / 0 / 0 |
| unit/pump | 874 | 51% | 253 / 303 / 304 / 14 / 0 / 0 |
| unit/equip | 485 | 81% | 47 / 122 / 270 / 46 / 0 / 0 |
| yesno/replaceDefeat | 374 | 10% | 0 / 374 / 0 / 0 / 0 / 0 |
| unit/spend | 344 | 56% | 90 / 129 / 124 / 1 / 0 / 0 |
| unit/defeat | 342 | 48% | 12 / 28 / 184 / 116 / 2 / 0 |
| unit/sacrifice | 102 | 84% | 64 / 22 / 14 / 2 / 0 / 0 |
| card/playFree | 99 | 99% | 0 / 66 / 33 / 0 / 0 / 0 |
| card/discard | 73 | 38% | 13 / 12 / 40 / 8 / 0 / 0 |
| yesno/draw | 69 | 100% | 0 / 69 / 0 / 0 / 0 / 0 |
| card/search | 68 | 65% | 29 / 28 / 11 / 0 / 0 / 0 |
| card/defeatGear | 65 | 98% | 0 / 57 / 8 / 0 / 0 / 0 |
| card/defeat | 48 | 98% | 43 / 4 / 1 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 50% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 4 | 0% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 1554 attacks. Reacted to 538 (deck won 33% (29–37) n=462): stole 403, stoleNothing 2, attackerGone 13, targetGone 102, bothGone 18. Let 1016 resolve (36% (32–41) n=455): stole 743, stoleNothing 1, attackerGone 2, targetGone 251, bothGone 19. Choices: endReact 1074, call 512, play 21, ability 12.

## S3-03 Cross (RRR) — 968 games, 48% won, 42305 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1310 | 51% (47–55) n=583 | 1623 → 1190 | 27% | 133 / 523 / 654 | 78% (72–82) n=249 | 52% (45–60) n=183 | 44% (40–49) n=404 |
| Animals Wrecker | attacked | 1171 | 61% (57–66) n=498 | 1145 → 1060 | 7% | 0 / 298 / 873 | 93% (88–96) n=193 | 87% (79–92) n=119 | 54% (49–59) n=395 |
| Dexter DeShawn: Off the Grid | ability | 913 | 45% (41–49) n=613 | 3184 → 913 | 71% | 39 / 145 / 729 | 69% (64–74) n=344 | 25% (18–33) n=122 | 15% (11–20) n=271 |
| V: Streetkid | attacked | 873 | 39% (35–43) n=594 | 1107 → 873 | 21% | 100 / 273 / 500 | 59% (53–64) n=281 | 45% (36–54) n=105 | 24% (20–29) n=306 |
| 6th Street Recruits | played | 872 | 49% (45–53) n=651 | 1539 → 865 | 44% | 506 / 201 / 165 | 63% (57–68) n=315 | 42% (36–48) n=266 | 33% (27–41) n=174 |
| Animals Wrecker | played | 861 | 52% (48–56) n=639 | 1156 → 861 | 26% | 0 / 589 / 272 | 71% (65–77) n=209 | 50% (42–59) n=133 | 44% (39–49) n=391 |
| Bonnie and Clyde | sold | 779 | 48% (44–52) n=602 | 2362 → 779 | 67% | 172 / 303 / 304 | 61% (54–68) n=197 | 48% (41–56) n=160 | 40% (35–46) n=331 |
| Over the Edge | sold | 754 | 50% (46–54) n=601 | 2410 → 754 | 69% | 131 / 299 / 324 | 66% (60–73) n=197 | 52% (44–60) n=139 | 40% (35–46) n=332 |
| V: Streetkid | called | 739 | 49% (45–52) n=739 | 739 → 739 | 0% | 348 / 192 / 199 | 59% (54–64) n=393 | 33% (27–40) n=172 | 40% (33–48) n=174 |
| Dexter DeShawn: Off the Grid | called | 719 | 48% (45–52) n=719 | 729 → 719 | 1% | 339 / 216 / 164 | 61% (56–66) n=411 | 34% (27–42) n=156 | 28% (22–36) n=152 |
| Adam Smasher: Ender of Legends | called | 701 | 50% (47–54) n=701 | 701 → 701 | 0% | 314 / 176 / 211 | 66% (61–70) n=406 | 33% (26–41) n=152 | 24% (18–32) n=143 |
| Meredith Stout: Stone Cold Corpo | played | 669 | 52% (47–56) n=532 | 2160 → 649 | 70% | 204 / 191 / 274 | 72% (65–78) n=190 | 44% (37–51) n=183 | 38% (32–45) n=227 |
| V: Streetkid | Go Solo (self-paid 658) | 658 | 39% (35–42) n=658 | 1788 → 658 | 63% | 117 / 194 / 347 | 56% (50–62) n=245 | 36% (28–45) n=111 | 25% (21–31) n=302 |
| Shattered Memories | sold | 653 | 47% (43–51) n=553 | 1537 → 653 | 58% | 158 / 272 / 223 | 62% (55–68) n=205 | 38% (30–47) n=125 | 41% (35–46) n=269 |
| Ruthless Lowlife | played | 645 | 46% (42–50) n=555 | 891 → 625 | 30% | 416 / 98 / 131 | 64% (58–69) n=284 | 27% (21–33) n=211 | 30% (21–40) n=91 |

(36 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1788 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24134 | 10% | 0 / 2015 / 6394 / 9206 / 6277 / 242 |
| gig/steal | 5056 | 27% | 219 / 556 / 2115 / 2140 / 26 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2213 | 62% | 0 / 1486 / 717 / 10 / 0 / 0 |
| gigValue/adjust | 1359 | 10% | 0 / 13 / 81 / 114 / 746 / 405 |
| unit/defeat | 1024 | 61% | 293 / 298 / 387 / 45 / 1 / 0 |
| mulligan | 968 | 19% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 901 | 76% | 0 / 901 / 0 / 0 / 0 / 0 |
| card/search | 809 | 71% | 389 / 233 / 135 / 49 / 3 / 0 |
| unit/pump | 714 | 59% | 233 / 267 / 207 / 7 / 0 / 0 |
| card/playFree | 542 | 63% | 0 / 131 / 387 / 24 / 0 / 0 |
| unit/equip | 424 | 87% | 137 / 122 / 144 / 21 / 0 / 0 |
| unit/sacrifice | 93 | 73% | 45 / 21 / 25 / 2 / 0 / 0 |
| card/discard | 58 | 50% | 20 / 15 / 23 / 0 / 0 / 0 |
| yesno/draw | 39 | 100% | 0 / 39 / 0 / 0 / 0 / 0 |
| unit/call | 36 | 100% | 0 / 12 / 24 / 0 / 0 / 0 |
| card/defeat | 33 | 94% | 28 / 5 / 0 / 0 / 0 / 0 |
| yesno/call | 21 | 100% | 0 / 21 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 57% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 50% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2063 attacks. Reacted to 771 (deck won 42% (38–46) n=590): stole 381, attackerGone 36, targetGone 308, bothGone 45, noneGone 1. Let 1292 resolve (49% (45–53) n=557): stole 917, stoleNothing 12, attackerGone 8, targetGone 294, bothGone 61. Choices: endReact 1380, call 541, block 284, play 8.

## S3-05 Counter (RRG) — 968 games, 47% won, 42960 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1521 | 52% (48–55) n=644 | 1822 → 1365 | 25% | 144 / 527 / 850 | 75% (70–80) n=290 | 60% (53–66) n=204 | 43% (39–48) n=446 |
| Animals Wrecker | attacked | 1160 | 61% (57–65) n=512 | 1146 → 1086 | 5% | 0 / 278 / 882 | 85% (79–89) n=190 | 82% (74–88) n=107 | 56% (51–61) n=414 |
| V: Streetkid | attacked | 1015 | 40% (36–44) n=630 | 1281 → 1015 | 21% | 172 / 381 / 462 | 51% (45–56) n=348 | 51% (41–60) n=104 | 32% (27–37) n=306 |
| Valentino Street Racer | attacked | 953 | 47% (42–51) n=518 | 1334 → 866 | 35% | 53 / 301 / 599 | 70% (63–76) n=204 | 48% (40–56) n=139 | 38% (33–44) n=324 |
| Pepe Najarro: Working Doubles | played | 897 | 50% (46–53) n=670 | 1684 → 890 | 47% | 492 / 226 / 179 | 58% (52–63) n=298 | 49% (43–54) n=292 | 37% (31–44) n=191 |
| Hanako Arasaka: Daughter of the Emperor | ability | 894 | 41% (38–45) n=599 | 3312 → 894 | 73% | 35 / 242 / 617 | 63% (58–68) n=299 | 35% (27–45) n=108 | 18% (14–23) n=312 |
| Valentino Street Racer | played | 838 | 45% (42–49) n=622 | 2154 → 794 | 63% | 328 / 283 / 227 | 60% (54–66) n=260 | 37% (31–43) n=245 | 36% (30–43) n=204 |
| Animals Wrecker | played | 800 | 55% (51–59) n=615 | 1249 → 800 | 36% | 0 / 577 / 223 | 69% (63–75) n=199 | 54% (45–62) n=119 | 50% (45–55) n=373 |
| Satori: Sword of Saburo | sold | 796 | 47% (43–51) n=600 | 1455 → 796 | 45% | 360 / 236 / 200 | 52% (46–58) n=260 | 42% (35–48) n=220 | 46% (39–52) n=221 |
| Adam Smasher: Ender of Legends | called | 758 | 48% (44–52) n=758 | 758 → 758 | 0% | 389 / 236 / 133 | 56% (52–61) n=463 | 39% (32–46) n=178 | 29% (22–38) n=117 |
| V: Streetkid | called | 752 | 46% (42–49) n=752 | 752 → 752 | 0% | 431 / 207 / 114 | 52% (47–57) n=445 | 39% (31–46) n=161 | 35% (28–43) n=146 |
| Hanako Arasaka: Daughter of the Emperor | called | 731 | 48% (44–52) n=731 | 731 → 731 | 0% | 337 / 255 / 139 | 57% (52–61) n=481 | 35% (27–44) n=128 | 27% (20–36) n=122 |
| Memory Relapse | sold | 723 | 49% (45–53) n=565 | 2202 → 723 | 67% | 143 / 296 / 284 | 58% (51–65) n=199 | 42% (33–51) n=118 | 46% (41–52) n=324 |
| V: Streetkid | Go Solo (self-paid 682) | 682 | 38% (34–42) n=682 | 1760 → 682 | 61% | 194 / 263 / 225 | 48% (42–53) n=291 | 34% (26–43) n=112 | 29% (24–35) n=279 |
| Bonnie and Clyde | sold | 608 | 45% (40–49) n=477 | 2932 → 608 | 79% | 94 / 232 / 282 | 57% (49–64) n=157 | 50% (40–59) n=101 | 38% (32–43) n=288 |

(35 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1761 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24132 | 8% | 0 / 2065 / 6296 / 8101 / 7281 / 389 |
| gig/steal | 5475 | 28% | 282 / 612 / 2068 / 2469 / 44 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| unit/defeat | 1496 | 64% | 440 / 442 / 544 / 70 / 0 / 0 |
| unit/ready | 1088 | 77% | 0 / 572 / 502 / 14 / 0 / 0 |
| mulligan | 968 | 30% | 0 / 968 / 0 / 0 / 0 / 0 |
| react | 954 | 44% | 0 / 553 / 401 / 0 / 0 / 0 |
| gig/swapGive | 894 | 41% | 42 / 120 / 444 / 281 / 7 / 0 |
| gig/swapTake | 894 | 30% | 55 / 101 / 393 / 336 / 9 / 0 |
| card/search | 798 | 72% | 329 / 303 / 160 / 6 / 0 / 0 |
| unit/adrenaline | 608 | 83% | 399 / 162 / 47 / 0 / 0 / 0 |
| card/playFree | 561 | 77% | 0 / 214 / 341 / 6 / 0 / 0 |
| gigValue/adjust | 299 | 7% | 0 / 9 / 95 / 15 / 38 / 142 |
| unit/spend | 266 | 71% | 131 / 78 / 57 / 0 / 0 / 0 |
| unit/equip | 209 | 84% | 21 / 67 / 97 / 24 / 0 / 0 |
| gigValue/setGig | 117 | 5% | 0 / 0 / 7 / 12 / 23 / 75 |
| unit/sacrifice | 99 | 86% | 68 / 19 / 12 / 0 / 0 / 0 |
| card/discard | 83 | 40% | 10 / 22 / 41 / 10 / 0 / 0 |
| unit/pump | 66 | 82% | 41 / 12 / 13 / 0 / 0 / 0 |
| yesno/draw | 54 | 100% | 0 / 54 / 0 / 0 / 0 / 0 |
| card/defeat | 20 | 95% | 17 / 2 / 1 / 0 / 0 / 0 |
| mode/foolOnTheHill | 4 | 100% | 0 / 4 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 33% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 951 attacks. Reacted to 535 (deck won 41% (37–46) n=482): stole 427, targetGone 98, bothGone 10. Let 416 resolve (39% (33–45) n=252): stole 291, stoleNothing 3, targetGone 114, bothGone 8. Choices: call 533, endReact 418, play 3.

## S3-06 Counter (RBG) — 968 games, 44% won, 42402 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| MaxTac AV | attacked | 1303 | 55% (51–59) n=542 | 1377 → 1181 | 14% | 0 / 631 / 672 | 76% (71–81) n=293 | 60% (52–68) n=133 | 46% (41–52) n=326 |
| Psycho Squad | attacked | 1245 | 51% (47–55) n=594 | 1485 → 1132 | 24% | 141 / 520 / 584 | 76% (70–80) n=262 | 48% (41–56) n=178 | 44% (39–49) n=363 |
| Psycho Squad | played | 1009 | 47% (44–51) n=723 | 1743 → 996 | 43% | 443 / 370 / 196 | 61% (56–66) n=317 | 37% (31–42) n=282 | 40% (35–46) n=266 |
| Valentino Street Racer | played | 987 | 44% (40–48) n=706 | 1955 → 892 | 54% | 280 / 538 / 169 | 58% (53–63) n=313 | 29% (23–35) n=233 | 41% (35–47) n=261 |
| Hanako Arasaka: Daughter of the Emperor | ability | 885 | 37% (34–41) n=612 | 3228 → 885 | 73% | 20 / 387 / 478 | 63% (57–69) n=266 | 31% (23–40) n=109 | 19% (15–23) n=365 |
| MaxTac AV | played | 868 | 50% (47–54) n=651 | 1265 → 868 | 31% | 415 / 297 / 156 | 67% (62–72) n=306 | 40% (34–47) n=218 | 39% (33–45) n=248 |
| Placide: Voodoo Sentinel | played | 825 | 49% (45–52) n=678 | 983 → 825 | 16% | 0 / 0 / 825 | 85% (79–90) n=189 | 77% (65–85) n=64 | 33% (29–37) n=485 |
| Valentino Street Racer | attacked | 792 | 48% (44–53) n=451 | 1218 → 690 | 43% | 53 / 259 / 480 | 74% (67–79) n=199 | 43% (35–53) n=113 | 40% (34–46) n=267 |
| Adam Smasher: Ender of Legends | called | 758 | 46% (43–50) n=758 | 758 → 758 | 0% | 366 / 311 / 81 | 56% (51–60) n=478 | 30% (22–38) n=128 | 30% (24–38) n=152 |
| Nocturne OP55 N1 | sold | 758 | 47% (43–51) n=607 | 1796 → 758 | 58% | 229 / 327 / 202 | 63% (57–68) n=275 | 42% (33–50) n=125 | 36% (31–41) n=302 |
| Hanako Arasaka: Daughter of the Emperor | called | 737 | 45% (41–48) n=737 | 737 → 737 | 0% | 353 / 317 / 67 | 55% (50–59) n=460 | 29% (22–38) n=120 | 27% (20–34) n=157 |
| Jackie Welles: Pour One Out For Me | called | 710 | 45% (42–49) n=710 | 710 → 710 | 0% | 366 / 275 / 69 | 54% (50–59) n=448 | 33% (25–41) n=123 | 27% (21–35) n=139 |
| Adam Smasher: Ender of Legends | attacked | 613 | 56% (52–61) n=464 | 655 → 613 | 6% | 0 / 0 / 613 | 93% (89–95) n=221 | 69% (58–78) n=77 | 28% (23–34) n=246 |
| Industrial Assembly | sold | 599 | 47% (42–51) n=501 | 985 → 599 | 39% | 281 / 170 / 148 | 61% (54–67) n=204 | 35% (28–42) n=167 | 41% (34–48) n=189 |
| Floor It | sold | 571 | 47% (42–51) n=499 | 955 → 571 | 40% | 254 / 136 / 181 | 63% (56–70) n=178 | 41% (34–48) n=173 | 39% (32–46) n=185 |

(32 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22223 | 8% | 0 / 1981 / 6069 / 8614 / 5430 / 129 |
| gig/steal | 4287 | 27% | 142 / 648 / 1809 / 1675 / 13 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/swapGive | 1751 | 43% | 69 / 216 / 1089 / 371 / 6 / 0 |
| gig/swapTake | 1615 | 38% | 194 / 300 / 705 / 408 / 8 / 0 |
| gigValue/adjust | 1432 | 26% | 0 / 70 / 518 / 514 / 279 / 51 |
| react | 1186 | 49% | 0 / 736 / 450 / 0 / 0 / 0 |
| unit/bottomdeck | 1121 | 50% | 278 / 323 / 510 / 10 / 0 / 0 |
| mulligan | 968 | 29% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/discard | 962 | 57% | 11 / 387 / 540 / 24 / 0 / 0 |
| unit/adrenaline | 715 | 64% | 377 / 250 / 88 / 0 / 0 / 0 |
| unit/defeat | 518 | 42% | 73 / 123 / 296 / 26 / 0 / 0 |
| unit/spend | 402 | 59% | 146 / 157 / 97 / 2 / 0 / 0 |
| unit/bottomdeckOwn | 215 | 75% | 114 / 77 / 24 / 0 / 0 / 0 |
| mode/mode | 210 | 100% | 0 / 0 / 210 / 0 / 0 / 0 |
| unit/equip | 204 | 84% | 3 / 54 / 129 / 18 / 0 / 0 |
| unit/ready | 175 | 85% | 0 / 123 / 52 / 0 / 0 / 0 |
| unit/sacrifice | 103 | 82% | 59 / 25 / 19 / 0 / 0 / 0 |
| yesno/draw | 96 | 100% | 0 / 96 / 0 / 0 / 0 / 0 |
| unit/weaken | 85 | 69% | 15 / 40 / 29 / 1 / 0 / 0 |
| unit/cantAttack | 69 | 57% | 21 / 29 / 19 / 0 / 0 / 0 |
| card/playFree | 58 | 100% | 0 / 45 / 13 / 0 / 0 / 0 |
| gigValue/setGig | 51 | 8% | 0 / 0 / 4 / 7 / 13 / 27 |
| card/discardForNothing | 45 | 0% | 0 / 20 / 23 / 2 / 0 / 0 |
| unit/call | 28 | 100% | 0 / 10 / 18 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 57% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 4 | 0% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 1156 attacks. Reacted to 586 (deck won 38% (34–42) n=518): stole 455, attackerGone 3, targetGone 102, bothGone 26. Let 570 resolve (36% (31–41) n=348): stole 414, stoleNothing 1, targetGone 131, bothGone 24. Choices: call 544, endReact 578, play 64.

## S3-07 Explorer (RRG) — 968 games, 49% won, 45622 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1446 | 52% (48–56) n=641 | 1770 → 1287 | 27% | 113 / 481 / 852 | 77% (72–82) n=297 | 57% (50–63) n=216 | 43% (38–48) n=414 |
| Pepe Najarro: Working Doubles | attacked | 1393 | 54% (50–58) n=614 | 1693 → 1258 | 26% | 111 / 468 / 814 | 75% (70–80) n=291 | 60% (53–66) n=201 | 46% (41–51) n=389 |
| Animals Wrecker | attacked | 1332 | 59% (55–64) n=553 | 1250 → 1182 | 5% | 0 / 328 / 1004 | 83% (78–88) n=229 | 81% (73–87) n=135 | 52% (48–57) n=410 |
| V: Streetkid | attacked | 1106 | 45% (42–49) n=710 | 1375 → 1106 | 20% | 137 / 280 / 689 | 61% (56–66) n=401 | 54% (46–63) n=123 | 28% (24–34) n=324 |
| Hanako Arasaka: Daughter of the Emperor | ability | 990 | 40% (36–44) n=638 | 3409 → 990 | 71% | 22 / 156 / 812 | 64% (59–69) n=329 | 26% (19–34) n=131 | 15% (11–19) n=326 |
| 6th Street Recruits | played | 929 | 51% (47–54) n=670 | 1806 → 907 | 50% | 434 / 185 / 310 | 64% (58–69) n=284 | 48% (42–54) n=286 | 38% (32–44) n=225 |
| Animals Wrecker | played | 916 | 55% (52–59) n=661 | 1231 → 916 | 26% | 0 / 600 / 316 | 70% (63–75) n=228 | 60% (52–67) n=160 | 47% (42–52) n=398 |
| Pepe Najarro: Working Doubles | played | 887 | 50% (46–54) n=652 | 1690 → 878 | 48% | 414 / 201 / 272 | 59% (53–64) n=289 | 47% (41–53) n=261 | 40% (34–46) n=238 |
| Valentino Street Racer | played | 872 | 50% (46–54) n=620 | 2218 → 816 | 63% | 222 / 250 / 400 | 69% (63–74) n=258 | 45% (38–52) n=192 | 31% (26–37) n=280 |
| Valentino Street Racer | attacked | 824 | 51% (46–55) n=449 | 1135 → 729 | 36% | 34 / 198 / 592 | 74% (67–79) n=189 | 63% (55–71) n=126 | 36% (31–42) n=283 |
| V: Streetkid | Go Solo (self-paid 769) | 769 | 44% (41–48) n=769 | 1973 → 769 | 61% | 144 / 184 / 441 | 61% (56–66) n=330 | 39% (30–49) n=100 | 29% (25–35) n=339 |
| Johnny Silverhand: Rocking Renegade | called | 763 | 50% (47–54) n=763 | 776 → 763 | 2% | 365 / 227 / 171 | 58% (54–62) n=506 | 41% (33–49) n=132 | 30% (23–39) n=125 |
| V: Streetkid | called | 754 | 49% (46–53) n=754 | 754 → 754 | 0% | 425 / 177 / 152 | 57% (53–61) n=479 | 39% (32–48) n=142 | 33% (26–41) n=133 |
| Bonnie and Clyde | sold | 753 | 49% (44–53) n=577 | 2685 → 753 | 72% | 157 / 267 / 329 | 61% (54–67) n=221 | 51% (42–59) n=128 | 41% (35–46) n=318 |
| Hanako Arasaka: Daughter of the Emperor | called | 748 | 51% (47–55) n=748 | 748 → 748 | 0% | 368 / 216 / 164 | 56% (52–61) n=489 | 46% (38–55) n=134 | 35% (27–44) n=125 |

(32 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 26518 | 8% | 0 / 2060 / 6835 / 8721 / 8351 / 551 |
| gig/steal | 5988 | 27% | 280 / 676 / 2546 / 2454 / 32 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| unit/defeat | 1035 | 68% | 366 / 301 / 292 / 75 / 1 / 0 |
| gig/swapGive | 990 | 43% | 46 / 92 / 422 / 421 / 9 / 0 |
| gig/swapTake | 990 | 24% | 43 / 90 / 410 / 436 / 11 / 0 |
| react | 975 | 46% | 0 / 531 / 444 / 0 / 0 / 0 |
| mulligan | 968 | 19% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 734 | 76% | 376 / 266 / 92 / 0 / 0 / 0 |
| unit/adrenaline | 732 | 67% | 352 / 211 / 166 / 3 / 0 / 0 |
| card/playFree | 643 | 70% | 0 / 167 / 427 / 49 / 0 / 0 |
| gigValue/adjust | 581 | 3% | 0 / 7 / 89 / 7 / 44 / 434 |
| unit/lagAttack | 530 | 82% | 89 / 117 / 302 / 22 / 0 / 0 |
| unit/ready | 392 | 86% | 0 / 314 / 78 / 0 / 0 / 0 |
| unit/equip | 177 | 82% | 28 / 44 / 74 / 31 / 0 / 0 |
| unit/spend | 138 | 63% | 59 / 46 / 33 / 0 / 0 / 0 |
| unit/pump | 91 | 73% | 39 / 23 / 29 / 0 / 0 / 0 |
| unit/sacrifice | 91 | 86% | 60 / 14 / 13 / 4 / 0 / 0 |
| card/discard | 72 | 49% | 12 / 17 / 38 / 5 / 0 / 0 |
| yesno/draw | 49 | 100% | 0 / 49 / 0 / 0 / 0 / 0 |
| unit/call | 27 | 100% | 0 / 6 / 21 / 0 / 0 / 0 |
| yesno/call | 14 | 100% | 0 / 14 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 10 | 70% | 0 / 10 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 5 | 20% | 0 / 5 / 0 / 0 / 0 / 0 |

Reaction windows: 975 attacks. Reacted to 523 (deck won 43% (39–48) n=468): stole 434, stoleNothing 1, targetGone 83, bothGone 5. Let 452 resolve (40% (34–47) n=241): stole 317, stoleNothing 1, targetGone 124, bothGone 10. Choices: call 523, endReact 452.

## S3-08 Explorer (RRB) — 968 games, 48% won, 41223 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Psycho Squad | attacked | 1341 | 51% (47–55) n=579 | 1676 → 1210 | 28% | 106 / 475 / 760 | 78% (73–83) n=249 | 57% (50–64) n=173 | 44% (40–49) n=410 |
| 6th Street Recruits | attacked | 1227 | 51% (47–55) n=573 | 1574 → 1129 | 28% | 101 / 417 / 709 | 78% (72–83) n=241 | 51% (44–59) n=170 | 44% (39–49) n=399 |
| Animals Wrecker | attacked | 1207 | 59% (54–63) n=525 | 1176 → 1115 | 5% | 0 / 340 / 867 | 86% (81–90) n=189 | 82% (75–88) n=129 | 52% (47–57) n=414 |
| Dexter DeShawn: Off the Grid | ability | 982 | 45% (41–49) n=651 | 3441 → 982 | 71% | 24 / 177 / 781 | 70% (65–74) n=364 | 20% (13–29) n=94 | 19% (15–23) n=330 |
| 6th Street Recruits | played | 846 | 50% (46–53) n=639 | 1580 → 836 | 47% | 421 / 203 / 222 | 61% (55–67) n=275 | 47% (41–53) n=240 | 39% (33–45) n=228 |
| Psycho Squad | played | 845 | 49% (45–53) n=632 | 1587 → 840 | 47% | 443 / 192 / 210 | 64% (58–69) n=269 | 43% (37–49) n=263 | 32% (26–38) n=215 |
| Bonnie and Clyde | sold | 840 | 50% (46–54) n=630 | 1920 → 840 | 56% | 262 / 350 / 228 | 61% (55–67) n=214 | 46% (39–53) n=183 | 43% (38–48) n=339 |
| Animals Wrecker | played | 833 | 53% (49–57) n=638 | 1136 → 833 | 27% | 0 / 578 / 255 | 72% (64–78) n=160 | 56% (47–64) n=127 | 45% (40–50) n=421 |
| Yorinobu Arasaka: Steel Dragon | attacked | 820 | 60% (55–64) n=448 | 817 → 746 | 9% | 0 / 0 / 820 | 88% (83–91) n=220 | 75% (63–83) n=71 | 46% (40–52) n=298 |
| Yorinobu Arasaka: Steel Dragon | played | 803 | 52% (48–56) n=616 | 983 → 803 | 18% | 0 / 400 / 403 | 78% (71–84) n=156 | 65% (54–73) n=93 | 42% (38–47) n=448 |
| Swordwise Huscle | played | 767 | 44% (40–48) n=577 | 2090 → 708 | 66% | 246 / 220 / 301 | 65% (59–71) n=227 | 30% (25–37) n=207 | 32% (26–38) n=216 |
| Adam Smasher: Ender of Legends | called | 752 | 50% (46–53) n=752 | 752 → 752 | 0% | 412 / 174 / 166 | 59% (54–63) n=484 | 38% (30–46) n=127 | 28% (22–36) n=141 |
| Dexter DeShawn: Off the Grid | called | 751 | 51% (48–55) n=751 | 752 → 751 | 0% | 412 / 197 / 142 | 60% (55–64) n=436 | 39% (31–48) n=133 | 41% (34–48) n=182 |
| Swordwise Huscle | attacked | 745 | 46% (42–51) n=453 | 1118 → 675 | 40% | 17 / 193 / 535 | 83% (76–88) n=159 | 53% (43–62) n=108 | 33% (28–38) n=292 |
| Sasha Yakovleva: Won't Let You Down | called | 723 | 50% (46–54) n=723 | 723 → 723 | 0% | 392 / 171 / 160 | 58% (54–63) n=457 | 39% (31–47) n=131 | 32% (25–40) n=135 |

(35 more card uses in the JSON report.)

Legal but never taken: Sasha Yakovleva: Won't Let You Down (Legend play, legal in 2896 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24331 | 8% | 0 / 1974 / 6478 / 8726 / 6832 / 321 |
| gig/steal | 5685 | 24% | 131 / 521 / 2384 / 2617 / 32 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 1399 | 11% | 0 / 13 / 94 / 95 / 763 / 434 |
| unit/defeat | 1102 | 69% | 439 / 310 / 325 / 28 / 0 / 0 |
| mulligan | 968 | 15% | 0 / 968 / 0 / 0 / 0 / 0 |
| react | 961 | 48% | 0 / 601 / 360 / 0 / 0 / 0 |
| mode/mode | 960 | 76% | 0 / 915 / 45 / 0 / 0 / 0 |
| unit/pump | 747 | 62% | 281 / 284 / 166 / 16 / 0 / 0 |
| card/playFree | 730 | 71% | 0 / 263 / 459 / 8 / 0 / 0 |
| unit/equip | 113 | 78% | 22 / 21 / 48 / 22 / 0 / 0 |
| unit/sacrifice | 95 | 81% | 52 / 26 / 16 / 1 / 0 / 0 |
| unit/bottomdeck | 79 | 86% | 52 / 19 / 8 / 0 / 0 / 0 |
| unit/bottomdeckOwn | 79 | 63% | 28 / 37 / 14 / 0 / 0 / 0 |
| card/discard | 55 | 56% | 12 / 19 / 24 / 0 / 0 / 0 |
| yesno/draw | 29 | 100% | 0 / 29 / 0 / 0 / 0 / 0 |
| unit/call | 7 | 100% | 0 / 0 / 7 / 0 / 0 / 0 |
| yesno/call | 6 | 100% | 0 / 6 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 4 | 50% | 0 / 4 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 961 attacks. Reacted to 501 (deck won 32% (28–36) n=458): stole 400, attackerGone 3, targetGone 83, bothGone 15. Let 460 resolve (39% (33–45) n=256): stole 327, targetGone 126, bothGone 7. Choices: call 501, endReact 460.

## S4-02 Mutant (RGG) — 968 games, 61% won, 41847 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1377 | 68% (64–72) n=534 | 1486 → 1292 | 13% | 144 / 563 / 670 | 83% (78–86) n=321 | 65% (59–71) n=220 | 61% (55–66) n=283 |
| MaxTac AV | attacked | 1371 | 70% (65–73) n=500 | 1379 → 1260 | 9% | 0 / 638 / 733 | 82% (77–86) n=316 | 70% (62–76) n=161 | 64% (58–69) n=278 |
| Jackie Welles: Mama's Favorite | attacked | 1275 | 55% (51–59) n=658 | 1396 → 1275 | 9% | 0 / 518 / 757 | 70% (65–74) n=378 | 61% (53–68) n=148 | 47% (42–52) n=328 |
| Padre: Man of the Cross | ability | 928 | 53% (49–57) n=576 | 2889 → 928 | 68% | 16 / 187 / 725 | 69% (64–73) n=375 | 31% (24–40) n=122 | 25% (19–31) n=228 |
| Corpo Security | played | 872 | 59% (55–62) n=650 | 1647 → 831 | 50% | 362 / 271 / 239 | 68% (64–73) n=415 | 38% (31–46) n=172 | 41% (33–49) n=147 |
| Pepe Najarro: Working Doubles | played | 834 | 65% (61–69) n=634 | 1560 → 830 | 47% | 411 / 236 / 187 | 74% (69–79) n=320 | 59% (53–65) n=263 | 52% (44–60) n=145 |
| MaxTac AV | played | 800 | 63% (59–67) n=606 | 1224 → 800 | 35% | 393 / 223 / 184 | 76% (71–80) n=326 | 57% (50–64) n=210 | 45% (37–52) n=163 |
| Meredith Stout: Stone Cold Corpo | played | 761 | 59% (55–63) n=592 | 2287 → 744 | 67% | 243 / 205 / 313 | 69% (64–74) n=276 | 52% (46–59) n=221 | 51% (43–58) n=176 |
| Jackie Welles: Mama's Favorite | called | 731 | 61% (58–65) n=731 | 731 → 731 | 0% | 271 / 353 / 107 | 68% (63–72) n=437 | 45% (37–53) n=151 | 60% (52–68) n=143 |
| Adam Smasher: Ender of Legends | called | 729 | 60% (56–63) n=729 | 729 → 729 | 0% | 279 / 280 / 170 | 70% (65–74) n=460 | 44% (37–52) n=154 | 39% (31–48) n=115 |
| Padre: Man of the Cross | called | 699 | 64% (61–68) n=699 | 699 → 699 | 0% | 277 / 305 / 117 | 71% (67–75) n=435 | 53% (45–61) n=136 | 53% (45–62) n=128 |
| Jackie Welles: Mama's Favorite | Go Solo (self-paid 677) | 677 | 55% (51–59) n=677 | 1271 → 677 | 47% | 0 / 423 / 254 | 64% (58–69) n=266 | 52% (42–62) n=92 | 49% (43–54) n=319 |
| Meredith Stout: Stone Cold Corpo | attacked | 677 | 62% (57–66) n=372 | 963 → 643 | 33% | 54 / 241 / 382 | 78% (72–82) n=227 | 54% (46–62) n=131 | 47% (38–55) n=131 |
| Corporate Surveillance | sold | 625 | 58% (54–62) n=526 | 804 → 625 | 22% | 362 / 138 / 125 | 69% (62–74) n=239 | 51% (44–57) n=223 | 46% (37–55) n=111 |
| Synapse Burnout | sold | 561 | 61% (57–65) n=493 | 686 → 561 | 18% | 335 / 106 / 120 | 72% (66–78) n=231 | 53% (46–60) n=188 | 48% (39–58) n=97 |

(38 more card uses in the JSON report.)

Legal but never taken: Jackie Welles: Mama's Favorite (Legend play, legal in 1272 turns), Adam Smasher: Ender of Legends (Legend play, legal in 238 turns), Corporate Surveillance (played, legal in 746 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 21927 | 6% | 0 / 2158 / 6273 / 9117 / 4326 / 53 |
| gig/steal | 4531 | 35% | 266 / 766 / 2260 / 1231 / 8 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2936 | 60% | 0 / 1856 / 1062 / 18 / 0 / 0 |
| unit/ready | 1232 | 77% | 0 / 673 / 554 / 5 / 0 / 0 |
| mulligan | 968 | 21% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 940 | 61% | 321 / 285 / 323 / 11 / 0 / 0 |
| gigValue/setGig | 911 | 10% | 0 / 6 / 9 / 64 / 265 / 567 |
| mode/mode | 897 | 67% | 0 / 897 / 0 / 0 / 0 / 0 |
| gig/swapGive | 798 | 34% | 0 / 34 / 604 / 160 / 0 / 0 |
| unit/spend | 657 | 78% | 412 / 179 / 66 / 0 / 0 / 0 |
| gig/swapTake | 646 | 55% | 143 / 188 / 216 / 96 / 3 / 0 |
| unit/equip | 561 | 74% | 154 / 163 / 232 / 12 / 0 / 0 |
| yesno/replaceDefeat | 376 | 19% | 0 / 376 / 0 / 0 / 0 / 0 |
| unit/adrenaline | 191 | 61% | 97 / 66 / 28 / 0 / 0 / 0 |
| card/discard | 176 | 59% | 38 / 58 / 79 / 1 / 0 / 0 |
| unit/sacrifice | 85 | 84% | 54 / 22 / 9 / 0 / 0 / 0 |
| card/search | 45 | 47% | 0 / 11 / 30 / 4 / 0 / 0 |
| yesno/draw | 45 | 100% | 0 / 45 / 0 / 0 / 0 / 0 |
| unit/pump | 27 | 74% | 12 / 5 / 10 / 0 / 0 / 0 |
| card/playFree | 18 | 100% | 0 / 13 / 5 / 0 / 0 / 0 |
| mode/foolOnTheHill | 6 | 33% | 0 / 6 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2537 attacks. Reacted to 985 (deck won 54% (50–57) n=667): fizzled 34, stole 267, attackerGone 35, targetGone 595, bothGone 54. Let 1552 resolve (59% (56–63) n=632): stole 1206, stoleNothing 8, attackerGone 15, targetGone 247, bothGone 75, noneGone 1. Choices: endReact 1754, call 491, block 629, play 26, ability 36.

## S4-05 Mutant (RGG) — 968 games, 58% won, 42040 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1460 | 64% (60–68) n=562 | 1566 → 1343 | 14% | 145 / 565 / 750 | 79% (74–83) n=331 | 62% (55–68) n=235 | 55% (50–61) n=298 |
| MaxTac AV | attacked | 1385 | 66% (62–70) n=509 | 1401 → 1289 | 8% | 0 / 641 / 744 | 80% (76–84) n=324 | 70% (62–77) n=153 | 58% (52–63) n=286 |
| Jackie Welles: Mama's Favorite | attacked | 1371 | 55% (51–58) n=715 | 1484 → 1371 | 8% | 0 / 497 / 874 | 70% (65–74) n=416 | 60% (51–67) n=141 | 41% (36–46) n=353 |
| Padre: Man of the Cross | ability | 1118 | 51% (48–55) n=670 | 2945 → 1118 | 62% | 12 / 195 / 911 | 68% (64–72) n=438 | 35% (28–43) n=150 | 22% (17–27) n=270 |
| Corpo Security | played | 936 | 58% (54–61) n=680 | 1744 → 887 | 49% | 409 / 265 / 262 | 70% (66–74) n=412 | 41% (34–48) n=206 | 39% (32–47) n=157 |
| Pepe Najarro: Working Doubles | played | 921 | 61% (57–64) n=675 | 1644 → 908 | 45% | 451 / 224 / 246 | 71% (66–76) n=324 | 55% (49–60) n=298 | 52% (45–60) n=163 |
| MaxTac AV | played | 811 | 61% (57–65) n=619 | 1206 → 811 | 33% | 386 / 203 / 222 | 74% (69–78) n=339 | 56% (49–63) n=205 | 43% (36–50) n=176 |
| Jackie Welles: Mama's Favorite | called | 775 | 58% (55–62) n=775 | 775 → 775 | 0% | 256 / 372 / 147 | 67% (63–71) n=465 | 38% (30–46) n=133 | 50% (43–58) n=177 |
| Meredith Stout: Stone Cold Corpo | played | 766 | 57% (53–61) n=600 | 2240 → 748 | 67% | 197 / 210 / 359 | 68% (62–73) n=276 | 50% (43–57) n=207 | 41% (34–49) n=184 |
| Yorinobu Arasaka: Embracing Destruction | called | 738 | 58% (55–62) n=738 | 738 → 738 | 0% | 264 / 327 / 147 | 64% (60–68) n=466 | 47% (39–55) n=141 | 50% (41–58) n=131 |
| Jackie Welles: Mama's Favorite | Go Solo (self-paid 736) | 736 | 55% (51–58) n=736 | 1292 → 736 | 43% | 0 / 411 / 325 | 68% (62–72) n=320 | 49% (39–59) n=88 | 44% (39–50) n=328 |
| Padre: Man of the Cross | called | 703 | 60% (56–63) n=703 | 703 → 703 | 0% | 304 / 272 / 127 | 67% (62–71) n=420 | 41% (34–50) n=147 | 57% (49–65) n=136 |
| Synapse Burnout | sold | 602 | 55% (51–60) n=513 | 737 → 602 | 18% | 377 / 98 / 127 | 67% (60–72) n=231 | 47% (40–53) n=222 | 47% (37–57) n=93 |
| Corporate Surveillance | sold | 593 | 56% (51–60) n=512 | 799 → 593 | 26% | 311 / 142 / 140 | 65% (59–71) n=233 | 48% (40–55) n=176 | 47% (39–55) n=140 |
| Meredith Stout: Stone Cold Corpo | attacked | 585 | 61% (56–66) n=337 | 821 → 565 | 31% | 42 / 204 / 339 | 79% (73–84) n=211 | 56% (46–65) n=97 | 44% (36–52) n=130 |

(35 more card uses in the JSON report.)

Legal but never taken: Synapse Burnout (played, legal in 754 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22252 | 6% | 0 / 2218 / 6391 / 9312 / 4284 / 47 |
| gig/steal | 4450 | 35% | 267 / 771 / 2176 / 1224 / 12 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3014 | 60% | 0 / 1912 / 1083 / 19 / 0 / 0 |
| gigValue/setGig | 1099 | 9% | 0 / 7 / 9 / 58 / 320 / 705 |
| mulligan | 968 | 21% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/ready | 956 | 78% | 0 / 529 / 424 / 3 / 0 / 0 |
| mode/mode | 892 | 64% | 0 / 892 / 0 / 0 / 0 / 0 |
| unit/defeat | 811 | 67% | 338 / 220 / 243 / 10 / 0 / 0 |
| gig/swapGive | 808 | 33% | 0 / 22 / 608 / 175 / 3 / 0 |
| gig/swapTake | 671 | 52% | 149 / 199 / 217 / 99 / 7 / 0 |
| unit/spend | 633 | 77% | 384 / 183 / 66 / 0 / 0 / 0 |
| unit/equip | 606 | 74% | 141 / 163 / 289 / 13 / 0 / 0 |
| yesno/replaceDefeat | 393 | 17% | 0 / 393 / 0 / 0 / 0 / 0 |
| card/discard | 185 | 52% | 47 / 37 / 100 / 1 / 0 / 0 |
| unit/adrenaline | 172 | 57% | 81 / 61 / 30 / 0 / 0 / 0 |
| unit/sacrifice | 102 | 89% | 66 / 26 / 10 / 0 / 0 / 0 |
| card/search | 51 | 67% | 0 / 23 / 27 / 1 / 0 / 0 |
| yesno/draw | 47 | 100% | 0 / 47 / 0 / 0 / 0 / 0 |
| card/playFree | 28 | 86% | 0 / 17 / 11 / 0 / 0 / 0 |
| unit/pump | 21 | 52% | 5 / 8 / 8 / 0 / 0 / 0 |
| mode/foolOnTheHill | 6 | 33% | 0 / 6 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 2551 attacks. Reacted to 1000 (deck won 51% (48–55) n=655): fizzled 35, stole 267, stoleNothing 1, attackerGone 40, targetGone 606, bothGone 49, noneGone 2. Let 1551 resolve (58% (54–62) n=646): stole 1183, stoleNothing 18, attackerGone 6, targetGone 257, bothGone 87. Choices: endReact 1811, call 470, block 671, ability 41, play 21.

## S4-07 Cross (RRG) — 968 games, 64% won, 45878 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Animals Wrecker | attacked | 1338 | 73% (69–77) n=539 | 1260 → 1208 | 4% | 0 / 306 / 1032 | 87% (83–90) n=307 | 85% (79–90) n=151 | 67% (62–72) n=363 |
| Pepe Najarro: Working Doubles | attacked | 1254 | 65% (61–69) n=573 | 1471 → 1140 | 23% | 125 / 402 / 727 | 79% (75–83) n=345 | 65% (58–71) n=204 | 53% (47–59) n=270 |
| 6th Street Recruits | attacked | 1172 | 67% (63–70) n=554 | 1428 → 1086 | 24% | 105 / 403 / 664 | 80% (75–84) n=336 | 66% (60–73) n=194 | 52% (46–58) n=271 |
| Jackie Welles: Mama's Favorite | attacked | 1004 | 58% (54–61) n=589 | 1131 → 1004 | 11% | 0 / 345 / 659 | 74% (70–78) n=365 | 73% (64–81) n=94 | 39% (34–45) n=280 |
| Dexter DeShawn: Off the Grid | ability | 964 | 59% (56–63) n=619 | 2716 → 964 | 65% | 25 / 94 / 845 | 78% (73–81) n=450 | 34% (26–43) n=114 | 18% (13–24) n=197 |
| MaxTac AV | attacked | 863 | 69% (65–74) n=389 | 997 → 816 | 18% | 0 / 438 / 425 | 79% (74–83) n=265 | 73% (63–81) n=95 | 64% (57–71) n=183 |
| Animals Wrecker | played | 860 | 66% (62–70) n=660 | 1180 → 860 | 27% | 0 / 571 / 289 | 76% (71–80) n=302 | 66% (58–74) n=137 | 58% (53–64) n=321 |
| Bonnie and Clyde | sold | 838 | 63% (59–67) n=627 | 2521 → 838 | 67% | 135 / 336 / 367 | 70% (64–75) n=283 | 71% (64–78) n=164 | 52% (46–58) n=271 |
| V: Streetkid | attacked | 776 | 57% (53–61) n=523 | 937 → 776 | 17% | 61 / 161 / 554 | 70% (65–75) n=320 | 65% (55–74) n=86 | 38% (32–45) n=207 |
| Pepe Najarro: Working Doubles | played | 755 | 63% (59–67) n=584 | 1751 → 741 | 58% | 347 / 178 / 230 | 69% (63–74) n=278 | 62% (56–68) n=248 | 48% (40–56) n=138 |
| 6th Street Recruits | played | 753 | 66% (62–69) n=584 | 1802 → 745 | 59% | 340 / 176 / 237 | 73% (68–78) n=282 | 62% (56–68) n=246 | 49% (41–57) n=137 |
| Satori: Sword of Saburo | sold | 732 | 65% (61–69) n=571 | 1409 → 732 | 48% | 344 / 235 / 153 | 74% (69–79) n=270 | 59% (52–65) n=204 | 56% (48–63) n=170 |
| V: Streetkid | called | 729 | 64% (61–67) n=729 | 729 → 729 | 0% | 280 / 210 / 239 | 71% (67–75) n=484 | 57% (48–66) n=117 | 45% (36–53) n=128 |
| Dexter DeShawn: Off the Grid | called | 720 | 64% (61–68) n=720 | 720 → 720 | 0% | 266 / 212 / 242 | 73% (69–77) n=476 | 55% (46–64) n=107 | 42% (34–50) n=137 |
| Jackie Welles: Mama's Favorite | called | 694 | 63% (60–67) n=694 | 694 → 694 | 0% | 247 / 233 / 214 | 71% (66–75) n=456 | 53% (44–62) n=126 | 46% (37–55) n=112 |

(34 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1813 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 25001 | 7% | 0 / 2236 / 6257 / 8868 / 7268 / 372 |
| gig/steal | 6075 | 29% | 379 / 981 / 2970 / 1732 / 13 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2366 | 64% | 0 / 1561 / 796 / 9 / 0 / 0 |
| gigValue/adjust | 1290 | 8% | 0 / 0 / 5 / 61 / 736 / 488 |
| mulligan | 968 | 18% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 865 | 73% | 0 / 865 / 0 / 0 / 0 / 0 |
| unit/pump | 718 | 46% | 159 / 250 / 291 / 18 / 0 / 0 |
| unit/defeat | 680 | 67% | 281 / 216 / 151 / 32 / 0 / 0 |
| card/search | 617 | 85% | 389 / 169 / 59 / 0 / 0 / 0 |
| gig/swapGive | 570 | 36% | 0 / 33 / 414 / 118 / 5 / 0 |
| card/playFree | 514 | 77% | 0 / 129 / 359 / 26 / 0 / 0 |
| yesno/replaceDefeat | 500 | 28% | 0 / 500 / 0 / 0 / 0 / 0 |
| gig/swapTake | 467 | 48% | 112 / 143 / 128 / 83 / 1 / 0 |
| unit/adrenaline | 443 | 65% | 229 / 133 / 79 / 2 / 0 / 0 |
| unit/equip | 344 | 81% | 68 / 107 / 144 / 25 / 0 / 0 |
| unit/ready | 235 | 89% | 0 / 192 / 43 / 0 / 0 / 0 |
| unit/sacrifice | 111 | 84% | 73 / 24 / 13 / 1 / 0 / 0 |
| gigValue/setGig | 99 | 2% | 0 / 0 / 6 / 14 / 21 / 58 |
| card/discard | 80 | 55% | 24 / 24 / 25 / 7 / 0 / 0 |
| yesno/draw | 28 | 100% | 0 / 28 / 0 / 0 / 0 / 0 |
| card/defeat | 25 | 96% | 21 / 4 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 9 | 56% | 0 / 9 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 2210 attacks. Reacted to 772 (deck won 56% (52–60) n=572): stole 300, stoleNothing 2, attackerGone 27, targetGone 401, bothGone 41, noneGone 1. Let 1438 resolve (64% (60–68) n=551): stole 965, stoleNothing 6, attackerGone 6, targetGone 337, bothGone 114, noneGone 10. Choices: block 329, endReact 1522, call 486, play 29.

## S4-14 Explorer (BGG) — 968 games, 46% won, 36532 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| V: Corporate Exile | attacked | 1519 | 46% (43–50) n=797 | 1737 → 1519 | 13% | 192 / 548 / 779 | 56% (52–60) n=512 | 50% (43–58) n=167 | 38% (33–43) n=318 |
| MaxTac AV | attacked | 1216 | 54% (50–59) n=484 | 1272 → 1116 | 12% | 0 / 518 / 698 | 67% (61–72) n=293 | 63% (54–71) n=111 | 47% (41–53) n=274 |
| Pepe Najarro: Working Doubles | attacked | 1157 | 50% (46–54) n=519 | 1357 → 1076 | 21% | 128 / 412 / 617 | 66% (60–72) n=275 | 48% (41–55) n=190 | 45% (39–51) n=281 |
| Goro Takemura: Hands Unclean | attacked | 928 | 41% (37–45) n=628 | 1346 → 928 | 31% | 45 / 269 / 614 | 60% (54–65) n=349 | 42% (33–51) n=103 | 27% (22–32) n=278 |
| NetWatch Netdriver | sold | 908 | 44% (41–48) n=665 | 1426 → 908 | 36% | 406 / 275 / 227 | 50% (45–55) n=346 | 43% (36–49) n=221 | 35% (29–42) n=199 |
| Pepe Najarro: Working Doubles | played | 839 | 47% (43–51) n=646 | 2013 → 832 | 59% | 372 / 221 / 246 | 56% (50–62) n=294 | 46% (41–52) n=288 | 34% (27–41) n=166 |
| V: Corporate Exile | Go Solo (self-paid 822) | 823 | 46% (42–49) n=823 | 1315 → 823 | 37% | 201 / 357 / 265 | 49% (45–54) n=413 | 41% (32–49) n=123 | 43% (37–48) n=287 |
| V: Corporate Exile | called | 818 | 46% (42–49) n=818 | 818 → 818 | 0% | 363 / 368 / 87 | 49% (44–53) n=545 | 39% (31–47) n=138 | 40% (32–48) n=135 |
| Goro Takemura: Hands Unclean | called | 812 | 47% (44–50) n=812 | 812 → 812 | 0% | 322 / 387 / 103 | 52% (48–57) n=572 | 28% (21–36) n=136 | 41% (32–51) n=104 |
| Saburo Arasaka: Stubborn Patriarch | called | 811 | 46% (43–50) n=811 | 811 → 811 | 0% | 284 / 431 / 96 | 51% (47–55) n=582 | 33% (25–42) n=114 | 37% (29–47) n=115 |
| Goro Takemura: Hands Unclean | Go Solo (self-paid 779) | 779 | 43% (40–47) n=779 | 1871 → 779 | 58% | 63 / 289 / 427 | 53% (47–58) n=331 | 46% (38–55) n=126 | 32% (27–37) n=322 |
| MaxTac AV | played | 767 | 49% (45–53) n=597 | 1422 → 767 | 46% | 303 / 269 / 195 | 60% (55–65) n=331 | 38% (32–45) n=188 | 31% (25–38) n=173 |
| Unlikely Bond | sold | 666 | 45% (41–50) n=529 | 2737 → 666 | 76% | 64 / 247 / 355 | 54% (48–60) n=259 | 55% (45–64) n=106 | 33% (27–39) n=235 |
| Corporate Surveillance | sold | 626 | 43% (39–47) n=522 | 808 → 626 | 23% | 378 / 113 / 135 | 49% (43–55) n=248 | 41% (34–48) n=200 | 26% (19–35) n=119 |
| We Gotta Live Together | sold | 563 | 42% (37–46) n=485 | 991 → 563 | 43% | 273 / 130 / 160 | 48% (42–55) n=242 | 41% (34–49) n=156 | 29% (21–37) n=126 |

(33 more card uses in the JSON report.)

Legal but never taken: V: Corporate Exile (Legend play, legal in 1317 turns), Goro Takemura: Hands Unclean (Legend play, legal in 1871 turns), Corporate Surveillance (played, legal in 792 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 21697 | 5% | 0 / 1980 / 6288 / 8241 / 5105 / 83 |
| gig/steal | 4622 | 39% | 573 / 752 / 1883 / 1403 / 11 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 1211 | 63% | 0 / 849 / 362 / 0 / 0 / 0 |
| mulligan | 968 | 32% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 831 | 63% | 294 / 229 / 305 / 3 / 0 / 0 |
| gig/swapGive | 766 | 39% | 0 / 28 / 569 / 167 / 2 / 0 |
| gig/swapTake | 650 | 55% | 150 / 193 / 185 / 119 / 3 / 0 |
| unit/equip | 429 | 81% | 147 / 122 / 153 / 7 / 0 / 0 |
| unit/adrenaline | 405 | 56% | 162 / 143 / 100 / 0 / 0 / 0 |
| card/discard | 373 | 70% | 20 / 195 / 152 / 6 / 0 / 0 |
| unit/bottomdeck | 252 | 46% | 55 / 82 / 111 / 4 / 0 / 0 |
| unit/sacrifice | 101 | 85% | 76 / 17 / 8 / 0 / 0 / 0 |
| unit/spend | 87 | 62% | 38 / 30 / 19 / 0 / 0 / 0 |
| mode/mode | 74 | 100% | 0 / 0 / 74 / 0 / 0 / 0 |
| unit/ready | 54 | 100% | 0 / 54 / 0 / 0 / 0 / 0 |
| unit/cantAttack | 42 | 52% | 12 / 18 / 12 / 0 / 0 / 0 |
| unit/bottomdeckOwn | 36 | 78% | 23 / 9 / 4 / 0 / 0 / 0 |
| mode/foolOnTheHill | 14 | 36% | 0 / 14 / 0 / 0 / 0 / 0 |
| yesno/draw | 13 | 100% | 0 / 13 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 11 | 0% | 0 / 11 / 0 / 0 / 0 / 0 |
| card/playFree | 10 | 100% | 0 / 9 / 1 / 0 / 0 / 0 |
| unit/call | 10 | 100% | 0 / 1 / 9 / 0 / 0 / 0 |
| card/discardForNothing | 4 | 0% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 1171 attacks. Reacted to 425 (deck won 44% (39–49) n=372): fizzled 39, stole 271, attackerGone 22, targetGone 74, bothGone 19. Let 746 resolve (41% (37–46) n=408): stole 551, stoleNothing 2, attackerGone 10, targetGone 151, bothGone 32. Choices: endReact 766, call 342, ability 40, block 63.

## S4-18 Explorer (RRG) — 968 games, 46% won, 38299 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Animals Wrecker | attacked | 1282 | 59% (55–63) n=540 | 1219 → 1141 | 6% | 0 / 373 / 909 | 80% (75–85) n=234 | 78% (69–84) n=107 | 55% (50–59) n=408 |
| 6th Street Recruits | attacked | 1238 | 53% (49–57) n=549 | 1503 → 1131 | 25% | 141 / 482 / 615 | 71% (66–77) n=259 | 45% (38–53) n=177 | 49% (44–55) n=358 |
| Animals Wrecker | played | 894 | 52% (48–56) n=673 | 1148 → 894 | 22% | 0 / 640 / 254 | 62% (56–69) n=213 | 52% (44–60) n=136 | 47% (42–51) n=415 |
| 6th Street Recruits | played | 837 | 50% (46–53) n=633 | 1434 → 827 | 42% | 472 / 170 / 195 | 64% (59–70) n=295 | 39% (34–45) n=266 | 39% (32–46) n=183 |
| Yorinobu Arasaka: Embracing Destruction | called | 797 | 47% (44–51) n=797 | 797 → 797 | 0% | 404 / 225 / 168 | 55% (51–59) n=504 | 32% (25–40) n=153 | 34% (27–42) n=140 |
| Adam Smasher: Ender of Legends | called | 781 | 45% (42–49) n=781 | 781 → 781 | 0% | 396 / 199 / 186 | 56% (51–60) n=503 | 24% (18–32) n=147 | 30% (23–38) n=131 |
| Meredith Stout: Stone Cold Corpo | played | 749 | 46% (42–50) n=582 | 2000 → 733 | 63% | 250 / 207 / 292 | 63% (56–69) n=213 | 39% (33–46) n=213 | 38% (32–44) n=253 |
| Panam Palmer: Nomad Cavalry | called | 748 | 47% (43–50) n=748 | 748 → 748 | 0% | 389 / 195 / 164 | 56% (52–61) n=462 | 31% (24–39) n=136 | 30% (23–38) n=150 |
| Over the Edge | sold | 747 | 45% (41–49) n=582 | 2296 → 747 | 67% | 121 / 318 / 308 | 56% (49–63) n=188 | 43% (35–51) n=139 | 38% (33–43) n=345 |
| MaxTac AV | attacked | 738 | 56% (51–61) n=363 | 858 → 714 | 17% | 0 / 358 / 380 | 72% (66–78) n=192 | 67% (56–77) n=76 | 48% (42–55) n=214 |
| Meredith Stout: Stone Cold Corpo | attacked | 679 | 51% (46–56) n=391 | 1185 → 656 | 45% | 57 / 210 / 412 | 75% (68–81) n=183 | 41% (32–49) n=123 | 37% (31–44) n=201 |
| Adam Smasher: Ender of Legends | attacked | 667 | 48% (44–52) n=522 | 720 → 667 | 7% | 0 / 0 / 667 | 91% (86–94) n=178 | 73% (63–81) n=92 | 22% (18–27) n=317 |
| Bonnie and Clyde | sold | 645 | 47% (43–52) n=527 | 2167 → 645 | 70% | 146 / 254 / 245 | 63% (56–70) n=182 | 44% (36–53) n=136 | 40% (34–46) n=269 |
| Appetite for Destruction | sold | 623 | 47% (42–51) n=534 | 863 → 623 | 28% | 351 / 130 / 142 | 58% (52–65) n=231 | 37% (31–44) n=185 | 38% (31–46) n=166 |
| Valentino Street Racer | played | 579 | 42% (37–46) n=492 | 1231 → 556 | 55% | 220 / 189 / 170 | 54% (47–61) n=193 | 31% (25–38) n=181 | 39% (32–47) n=159 |

(32 more card uses in the JSON report.)

Legal but never taken: Appetite for Destruction (played, legal in 717 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 21686 | 7% | 0 / 1689 / 6706 / 9114 / 4106 / 71 |
| gig/steal | 4844 | 27% | 142 / 631 / 2027 / 2010 / 34 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2380 | 67% | 0 / 1729 / 650 / 1 / 0 / 0 |
| unit/defeat | 1193 | 62% | 339 / 323 / 496 / 35 / 0 / 0 |
| mulligan | 968 | 24% | 0 / 968 / 0 / 0 / 0 / 0 |
| gig/swapGive | 529 | 37% | 0 / 33 / 414 / 81 / 1 / 0 |
| card/playFree | 521 | 78% | 0 / 235 / 281 / 5 / 0 / 0 |
| gig/swapTake | 433 | 45% | 88 / 109 / 128 / 107 / 1 / 0 |
| unit/adrenaline | 373 | 68% | 220 / 108 / 45 / 0 / 0 / 0 |
| card/discard | 365 | 42% | 47 / 152 / 157 / 9 / 0 / 0 |
| gigValue/adjust | 364 | 3% | 0 / 0 / 0 / 6 / 100 / 258 |
| unit/equip | 288 | 84% | 33 / 95 / 136 / 24 / 0 / 0 |
| unit/spend | 128 | 68% | 64 / 35 / 29 / 0 / 0 / 0 |
| unit/pump | 105 | 74% | 57 / 31 / 17 / 0 / 0 / 0 |
| unit/sacrifice | 96 | 89% | 65 / 23 / 8 / 0 / 0 / 0 |
| yesno/draw | 76 | 100% | 0 / 76 / 0 / 0 / 0 / 0 |
| card/search | 74 | 54% | 0 / 21 / 40 / 13 / 0 / 0 |
| mode/foolOnTheHill | 4 | 0% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 2188 attacks. Reacted to 704 (deck won 36% (32–40) n=520): stole 284, stoleNothing 2, attackerGone 10, targetGone 370, bothGone 38. Let 1484 resolve (44% (41–48) n=615): stole 1093, stoleNothing 13, attackerGone 5, targetGone 321, bothGone 52. Choices: endReact 1601, call 405, block 374.

## S4-19 Explorer (RRY) — 968 games, 59% won, 43883 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1264 | 62% (57–66) n=549 | 1528 → 1149 | 25% | 147 / 467 / 650 | 83% (78–87) n=273 | 57% (50–64) n=204 | 55% (49–60) n=321 |
| Animals Wrecker | attacked | 1153 | 68% (64–72) n=512 | 1117 → 1061 | 5% | 0 / 369 / 784 | 85% (80–89) n=235 | 82% (75–88) n=119 | 62% (57–67) n=352 |
| Yorinobu Arasaka: Steel Dragon | attacked | 928 | 68% (64–72) n=502 | 947 → 845 | 11% | 0 / 0 / 928 | 91% (87–94) n=276 | 74% (64–82) n=93 | 54% (48–59) n=285 |
| Animals Wrecker | played | 875 | 63% (59–67) n=665 | 1269 → 875 | 31% | 0 / 592 / 283 | 79% (74–84) n=233 | 61% (53–68) n=146 | 55% (50–60) n=382 |
| Dexter DeShawn: One Last Chance | attacked | 869 | 55% (50–59) n=466 | 1179 → 785 | 33% | 56 / 261 / 552 | 80% (74–85) n=191 | 62% (53–70) n=136 | 46% (41–52) n=304 |
| Dexter DeShawn: Off the Grid | ability | 841 | 52% (48–56) n=583 | 3091 → 841 | 73% | 18 / 145 / 678 | 75% (70–79) n=348 | 29% (22–38) n=109 | 20% (15–25) n=256 |
| 6th Street Recruits | played | 837 | 60% (56–63) n=632 | 1612 → 822 | 49% | 463 / 149 / 225 | 73% (68–78) n=292 | 53% (47–59) n=268 | 46% (39–54) n=158 |
| Yorinobu Arasaka: Steel Dragon | played | 837 | 61% (58–65) n=635 | 1042 → 837 | 20% | 0 / 462 / 375 | 79% (73–84) n=206 | 67% (57–75) n=111 | 52% (47–57) n=396 |
| Over the Edge | sold | 802 | 60% (56–64) n=619 | 2229 → 802 | 64% | 167 / 315 / 320 | 71% (65–77) n=239 | 58% (50–66) n=147 | 49% (44–55) n=316 |
| Rockn' Rockerboy | attacked | 801 | 65% (60–69) n=362 | 921 → 774 | 16% | 0 / 398 / 403 | 81% (75–86) n=205 | 70% (60–79) n=84 | 56% (49–62) n=209 |
| Dexter DeShawn: One Last Chance | played | 765 | 55% (51–59) n=575 | 1809 → 721 | 60% | 291 / 248 / 226 | 68% (62–73) n=253 | 43% (37–50) n=226 | 49% (42–56) n=183 |
| Adam Smasher: Ender of Legends | called | 737 | 61% (57–64) n=737 | 783 → 737 | 6% | 393 / 173 / 171 | 70% (66–74) n=474 | 53% (45–61) n=138 | 34% (27–43) n=125 |
| Dexter DeShawn: Off the Grid | called | 723 | 59% (56–63) n=723 | 761 → 723 | 5% | 330 / 191 / 202 | 67% (63–72) n=452 | 48% (40–57) n=122 | 44% (37–52) n=149 |
| Bonnie and Clyde | sold | 709 | 57% (53–61) n=560 | 1992 → 709 | 64% | 206 / 268 / 235 | 75% (69–80) n=213 | 50% (43–58) n=161 | 46% (40–52) n=264 |
| Viktor Vektor: Sit Down and Relax | called | 699 | 59% (55–62) n=699 | 711 → 699 | 2% | 375 / 161 / 163 | 69% (65–73) n=435 | 42% (34–50) n=138 | 40% (32–49) n=126 |

(32 more card uses in the JSON report.)

Legal but never taken: Appetite for Destruction (played, legal in 737 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23659 | 8% | 0 / 2099 / 6354 / 9258 / 5729 / 219 |
| gig/steal | 5347 | 27% | 189 / 716 / 2373 / 2049 / 20 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 2876 | 10% | 0 / 0 / 158 / 386 / 1767 / 565 |
| react | 2496 | 64% | 0 / 1771 / 722 / 3 / 0 / 0 |
| unit/defeat | 1044 | 61% | 297 / 298 / 420 / 29 / 0 / 0 |
| mulligan | 968 | 14% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 892 | 73% | 0 / 892 / 0 / 0 / 0 / 0 |
| card/playFree | 781 | 66% | 0 / 247 / 502 / 32 / 0 / 0 |
| unit/pump | 716 | 58% | 244 / 241 / 218 / 13 / 0 / 0 |
| card/search | 539 | 90% | 0 / 420 / 115 / 4 / 0 / 0 |
| unit/equip | 356 | 81% | 32 / 86 / 182 / 55 / 1 / 0 |
| card/look | 143 | 100% | 90 / 40 / 13 / 0 / 0 / 0 |
| unit/sacrifice | 94 | 78% | 50 / 24 / 20 / 0 / 0 / 0 |
| card/discard | 59 | 51% | 19 / 14 / 25 / 1 / 0 / 0 |
| yesno/draw | 38 | 100% | 0 / 38 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 2 | 50% | 0 / 2 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 2307 attacks. Reacted to 817 (deck won 50% (46–54) n=585): stole 320, stoleNothing 1, attackerGone 33, targetGone 419, bothGone 44. Let 1490 resolve (56% (52–60) n=599): stole 1021, stoleNothing 10, attackerGone 9, targetGone 388, bothGone 62. Choices: endReact 1591, call 489, block 416.

## S4-20 Explorer (RRB) — 968 games, 47% won, 39401 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| V: Corporate Exile | attacked | 1661 | 46% (42–49) n=806 | 1882 → 1661 | 12% | 185 / 793 / 683 | 60% (55–64) n=494 | 42% (35–49) n=165 | 40% (36–45) n=388 |
| Animals Wrecker | attacked | 1154 | 64% (59–68) n=506 | 1088 → 1036 | 5% | 0 / 227 / 927 | 89% (84–92) n=237 | 77% (68–84) n=109 | 56% (51–61) n=369 |
| Dexter DeShawn: Off the Grid | ability | 1037 | 45% (41–48) n=695 | 3588 → 1037 | 71% | 50 / 310 / 677 | 66% (61–70) n=414 | 24% (18–32) n=128 | 19% (15–24) n=301 |
| NetWatch Netdriver | sold | 888 | 48% (44–52) n=660 | 1117 → 888 | 21% | 490 / 225 / 173 | 61% (56–66) n=340 | 32% (27–38) n=249 | 42% (35–49) n=172 |
| Meredith Stout: Stone Cold Corpo | played | 848 | 48% (44–51) n=640 | 2026 → 841 | 58% | 374 / 222 / 252 | 64% (58–69) n=302 | 33% (28–39) n=266 | 35% (28–42) n=164 |
| Animals Wrecker | played | 846 | 54% (50–58) n=636 | 1208 → 846 | 30% | 0 / 599 / 247 | 67% (62–72) n=308 | 47% (38–56) n=109 | 45% (39–50) n=312 |
| V: Corporate Exile | Go Solo (self-paid 831) | 831 | 45% (42–49) n=831 | 1268 → 831 | 34% | 211 / 460 / 160 | 52% (47–57) n=396 | 33% (26–41) n=141 | 42% (36–48) n=294 |
| Nocturne OP55 N1 | sold | 808 | 49% (45–53) n=609 | 1663 → 808 | 51% | 278 / 329 / 201 | 58% (52–63) n=325 | 38% (31–46) n=167 | 44% (38–51) n=216 |
| Dexter DeShawn: Off the Grid | called | 807 | 47% (44–51) n=807 | 807 → 807 | 0% | 414 / 302 / 91 | 57% (52–61) n=500 | 27% (21–34) n=169 | 36% (29–45) n=138 |
| V: Corporate Exile | called | 786 | 49% (46–53) n=786 | 786 → 786 | 0% | 494 / 221 / 71 | 58% (53–62) n=484 | 34% (28–42) n=178 | 40% (31–48) n=124 |
| Adam Smasher: Ender of Legends | called | 767 | 49% (45–52) n=767 | 767 → 767 | 0% | 405 / 268 / 94 | 58% (54–63) n=503 | 28% (22–35) n=165 | 32% (24–42) n=99 |
| Over the Edge | sold | 709 | 45% (41–49) n=557 | 2459 → 709 | 71% | 118 / 279 / 312 | 54% (48–61) n=213 | 40% (32–49) n=129 | 37% (32–42) n=299 |
| Meredith Stout: Stone Cold Corpo | attacked | 694 | 52% (47–56) n=430 | 1226 → 679 | 45% | 103 / 255 / 336 | 69% (63–75) n=229 | 38% (31–46) n=149 | 38% (31–45) n=177 |
| Unlikely Bond | sold | 569 | 50% (46–55) n=462 | 2724 → 569 | 79% | 59 / 218 / 292 | 65% (58–71) n=190 | 43% (33–53) n=82 | 41% (35–47) n=247 |
| La Llorona: Ghost of the Past | played | 563 | 43% (39–48) n=491 | 1631 → 547 | 66% | 212 / 141 / 210 | 60% (53–67) n=196 | 26% (21–33) n=193 | 41% (33–49) n=135 |

(40 more card uses in the JSON report.)

Legal but never taken: V: Corporate Exile (Legend play, legal in 1268 turns), Reboot Optics (played, legal in 424 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22065 | 8% | 0 / 2305 / 6160 / 8343 / 5178 / 79 |
| gig/steal | 4496 | 33% | 373 / 700 / 1843 / 1567 / 13 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2337 | 63% | 0 / 1682 / 641 / 14 / 0 / 0 |
| gigValue/adjust | 1422 | 11% | 0 / 11 / 47 / 161 / 913 / 290 |
| mode/mode | 1080 | 64% | 0 / 938 / 142 / 0 / 0 / 0 |
| mulligan | 968 | 29% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 754 | 61% | 235 / 247 / 256 / 16 / 0 / 0 |
| unit/pump | 635 | 68% | 328 / 222 / 85 / 0 / 0 / 0 |
| unit/bottomdeck | 532 | 58% | 134 / 130 / 259 / 9 / 0 / 0 |
| card/discard | 510 | 74% | 13 / 270 / 216 / 11 / 0 / 0 |
| card/playFree | 267 | 75% | 0 / 115 / 150 / 2 / 0 / 0 |
| unit/bottomdeckOwn | 100 | 87% | 72 / 18 / 10 / 0 / 0 / 0 |
| card/search | 95 | 57% | 0 / 42 / 50 / 3 / 0 / 0 |
| unit/sacrifice | 87 | 86% | 52 / 21 / 14 / 0 / 0 / 0 |
| unit/cantAttack | 55 | 82% | 37 / 14 / 4 / 0 / 0 / 0 |
| yesno/draw | 39 | 100% | 0 / 39 / 0 / 0 / 0 / 0 |
| unit/equip | 27 | 67% | 17 / 4 / 5 / 1 / 0 / 0 |
| unit/weaken | 21 | 71% | 5 / 10 / 6 / 0 / 0 / 0 |
| mode/rivalChoice | 11 | 9% | 0 / 11 / 0 / 0 / 0 / 0 |
| unit/call | 10 | 100% | 0 / 5 / 5 / 0 / 0 / 0 |
| card/discardForNothing | 9 | 0% | 0 / 9 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 9 | 22% | 0 / 9 / 0 / 0 / 0 / 0 |

Reaction windows: 2078 attacks. Reacted to 755 (deck won 42% (38–46) n=575): stole 249, stoleNothing 4, attackerGone 46, targetGone 389, bothGone 53, noneGone 14. Let 1323 resolve (47% (43–51) n=589): stole 1005, stoleNothing 13, attackerGone 5, targetGone 251, bothGone 49. Choices: call 406, endReact 1469, block 428, play 34.

## S4-24 Explorer (RRB) — 968 games, 48% won, 42219 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Animals Wrecker | attacked | 1300 | 59% (55–64) n=525 | 1231 → 1172 | 5% | 0 / 311 / 989 | 81% (76–86) n=227 | 81% (72–87) n=104 | 53% (49–58) n=412 |
| 6th Street Recruits | attacked | 1103 | 52% (47–56) n=514 | 1355 → 1008 | 26% | 138 / 436 / 529 | 75% (69–81) n=207 | 56% (49–63) n=186 | 45% (40–50) n=331 |
| V: Streetkid | attacked | 1032 | 43% (40–47) n=653 | 1271 → 1032 | 19% | 150 / 326 / 556 | 59% (54–64) n=353 | 53% (44–61) n=118 | 30% (25–35) n=305 |
| Dexter DeShawn: Off the Grid | ability | 983 | 45% (41–49) n=643 | 3473 → 983 | 72% | 27 / 190 / 766 | 69% (64–73) n=377 | 33% (25–42) n=119 | 14% (11–19) n=291 |
| Animals Wrecker | played | 909 | 52% (48–56) n=684 | 1135 → 909 | 20% | 0 / 618 / 291 | 61% (55–67) n=246 | 63% (54–70) n=131 | 43% (38–48) n=404 |
| 6th Street Recruits | played | 844 | 51% (47–55) n=629 | 1543 → 838 | 46% | 449 / 175 / 220 | 61% (56–67) n=305 | 49% (43–55) n=258 | 38% (31–46) n=172 |
| Unlikely Bond | sold | 776 | 48% (44–52) n=592 | 2369 → 776 | 67% | 157 / 305 / 314 | 57% (50–64) n=217 | 49% (41–57) n=146 | 40% (35–46) n=322 |
| Meredith Stout: Stone Cold Corpo | played | 773 | 49% (45–53) n=585 | 2175 → 755 | 65% | 268 / 172 / 333 | 65% (59–71) n=221 | 44% (37–50) n=225 | 37% (31–43) n=232 |
| Dexter DeShawn: Off the Grid | called | 750 | 51% (47–54) n=750 | 750 → 750 | 0% | 390 / 251 / 109 | 57% (52–61) n=470 | 46% (37–54) n=134 | 36% (29–44) n=146 |
| Sasha Yakovleva: Won't Let You Down | called | 743 | 50% (46–53) n=743 | 743 → 743 | 0% | 393 / 206 / 144 | 56% (52–60) n=492 | 39% (31–48) n=135 | 35% (27–44) n=116 |
| V: Streetkid | called | 738 | 49% (46–53) n=738 | 738 → 738 | 0% | 436 / 181 / 121 | 54% (49–58) n=467 | 42% (35–50) n=156 | 40% (32–49) n=115 |
| V: Streetkid | Go Solo (self-paid 706) | 706 | 44% (40–47) n=706 | 1869 → 706 | 62% | 161 / 189 / 356 | 55% (49–60) n=326 | 44% (35–53) n=110 | 30% (25–36) n=270 |
| Shattered Memories | sold | 678 | 47% (43–51) n=585 | 1267 → 678 | 46% | 205 / 277 / 196 | 56% (49–62) n=227 | 48% (40–55) n=165 | 37% (31–43) n=244 |
| Chrome Reverie | sold | 650 | 49% (45–53) n=546 | 791 → 650 | 18% | 374 / 146 / 130 | 54% (48–60) n=253 | 45% (38–52) n=186 | 44% (36–51) n=154 |
| NetWatch Netdriver | sold | 631 | 47% (43–52) n=539 | 738 → 631 | 14% | 354 / 133 / 144 | 56% (50–62) n=245 | 41% (34–48) n=190 | 36% (29–44) n=151 |

(39 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1870 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23116 | 7% | 0 / 1919 / 6011 / 7672 / 7243 / 271 |
| gig/steal | 5207 | 28% | 265 / 688 / 2127 / 2091 / 36 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3184 | 65% | 0 / 2116 / 1066 / 2 / 0 / 0 |
| gigValue/adjust | 1396 | 10% | 0 / 1 / 11 / 81 / 865 / 438 |
| mulligan | 968 | 17% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 951 | 68% | 0 / 928 / 23 / 0 / 0 / 0 |
| card/search | 681 | 78% | 390 / 168 / 79 / 43 / 1 / 0 |
| unit/pump | 672 | 67% | 260 / 287 / 123 / 2 / 0 / 0 |
| unit/mustAttack | 467 | 61% | 174 / 149 / 142 / 2 / 0 / 0 |
| unit/defeat | 461 | 68% | 189 / 141 / 123 / 8 / 0 / 0 |
| unit/bottomdeck | 364 | 55% | 101 / 92 / 161 / 10 / 0 / 0 |
| card/discard | 330 | 72% | 7 / 175 / 142 / 6 / 0 / 0 |
| card/playFree | 257 | 57% | 0 / 45 / 176 / 36 / 0 / 0 |
| unit/bottomdeckOwn | 100 | 86% | 64 / 28 / 8 / 0 / 0 / 0 |
| unit/sacrifice | 81 | 91% | 55 / 13 / 13 / 0 / 0 / 0 |
| unit/cantAttack | 40 | 63% | 16 / 13 / 11 / 0 / 0 / 0 |
| unit/equip | 30 | 90% | 4 / 11 / 13 / 2 / 0 / 0 |
| yesno/draw | 19 | 100% | 0 / 19 / 0 / 0 / 0 / 0 |
| unit/call | 9 | 100% | 0 / 4 / 5 / 0 / 0 / 0 |
| mode/rivalChoice | 7 | 14% | 0 / 7 / 0 / 0 / 0 / 0 |
| card/discardForNothing | 5 | 0% | 0 / 3 / 2 / 0 / 0 / 0 |
| mode/foolOnTheHill | 2 | 50% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2766 attacks. Reacted to 974 (deck won 43% (39–46) n=659): stole 312, stoleNothing 1, attackerGone 48, targetGone 546, bothGone 67. Let 1792 resolve (51% (47–54) n=652): stole 1316, stoleNothing 13, attackerGone 19, targetGone 378, bothGone 66. Choices: block 611, endReact 2057, call 516.

## Samurai — 968 games, 35% won, 43412 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Johnny Silverhand: Never Stop Fighting | attacked | 1412 | 46% (41–50) n=498 | 985 → 932 | 5% | 0 / 262 / 1150 | 66% (60–71) n=287 | 64% (54–72) n=110 | 34% (29–40) n=300 |
| Rockn' Rockerboy | attacked | 1406 | 40% (37–45) n=571 | 1437 → 1292 | 10% | 0 / 630 / 776 | 61% (55–66) n=307 | 47% (39–56) n=125 | 32% (27–37) n=357 |
| Kerry Eurodyne: The Last Rockerboy | attacked | 931 | 38% (34–42) n=487 | 1276 → 866 | 32% | 111 / 379 / 441 | 56% (49–62) n=205 | 36% (29–43) n=160 | 29% (24–34) n=287 |
| Rockn' Rockerboy | played | 879 | 39% (35–43) n=662 | 1097 → 879 | 20% | 387 / 266 / 226 | 55% (50–60) n=323 | 29% (24–36) n=214 | 23% (18–29) n=239 |
| Kerry Eurodyne: The Last Rockerboy | played | 866 | 35% (32–39) n=641 | 1482 → 861 | 42% | 403 / 263 / 200 | 51% (46–57) n=305 | 27% (22–33) n=259 | 18% (13–24) n=203 |
| Johnny Silverhand: Never Stop Fighting | played | 799 | 40% (37–44) n=613 | 1427 → 799 | 44% | 0 / 482 / 317 | 56% (50–62) n=259 | 42% (32–52) n=93 | 30% (25–35) n=340 |
| Johnny Silverhand: Rocking Renegade | ability | 763 | 36% (32–40) n=522 | 2412 → 763 | 68% | 6 / 145 / 612 | 57% (51–63) n=266 | 33% (24–42) n=101 | 14% (10–19) n=263 |
| Kerry Eurodyne: Axe, Attitude, Audience | called | 727 | 34% (30–37) n=727 | 739 → 727 | 2% | 254 / 271 / 202 | 45% (41–50) n=433 | 17% (12–25) n=115 | 16% (12–22) n=179 |
| Johnny Silverhand: Rocking Renegade | called | 721 | 35% (32–39) n=721 | 728 → 721 | 1% | 283 / 273 / 165 | 46% (41–51) n=427 | 15% (10–22) n=141 | 24% (18–31) n=153 |
| Alt Cunningham: Soulkiller Architect | called | 699 | 34% (30–37) n=699 | 725 → 699 | 4% | 270 / 252 / 177 | 45% (40–50) n=417 | 21% (15–29) n=119 | 15% (10–21) n=163 |
| Alt Cunningham: Soulkiller Architect | ability | 689 | 33% (29–37) n=486 | 2795 → 689 | 75% | 27 / 113 / 549 | 58% (52–64) n=250 | 17% (11–25) n=102 | 8% (5–12) n=229 |
| Modded Kusanagi | played | 652 | 30% (26–35) n=410 | 1828 → 652 | 64% | 0 / 204 / 448 | 51% (43–59) n=146 | 44% (33–57) n=63 | 15% (12–20) n=288 |
| Japantown Jonin | played | 644 | 34% (30–38) n=553 | 993 → 631 | 36% | 341 / 159 / 144 | 48% (42–54) n=273 | 19% (14–26) n=165 | 26% (19–33) n=152 |
| Modded Kusanagi | attacked | 621 | 30% (26–35) n=393 | 637 → 621 | 3% | 0 / 198 / 423 | 52% (44–60) n=150 | 41% (30–54) n=63 | 13% (9–18) n=262 |
| Rita Wheeler: No Stupid Questions | played | 589 | 32% (28–36) n=498 | 1348 → 583 | 57% | 197 / 193 / 199 | 41% (35–48) n=212 | 28% (22–35) n=174 | 25% (19–32) n=163 |

(41 more card uses in the JSON report.)

Legal but never taken: Reboot Optics (played, legal in 825 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24334 | 11% | 0 / 1795 / 5931 / 10419 / 6006 / 183 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3843 | 32% | 223 / 621 / 1656 / 1335 / 8 / 0 |
| react | 2689 | 62% | 0 / 1726 / 948 / 15 / 0 / 0 |
| yesno/kerryReroll | 2216 | 55% | 0 / 2216 / 0 / 0 / 0 / 0 |
| mulligan | 968 | 28% | 0 / 968 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 839 | 13% | 0 / 15 / 83 / 140 / 387 / 214 |
| card/discard | 832 | 48% | 52 / 295 / 433 / 52 / 0 / 0 |
| unit/lagAttack | 763 | 82% | 183 / 258 / 315 / 7 / 0 / 0 |
| unit/equip | 687 | 82% | 176 / 186 / 266 / 59 / 0 / 0 |
| unit/pump | 644 | 80% | 301 / 141 / 195 / 7 / 0 / 0 |
| unit/bottomdeck | 377 | 56% | 134 / 90 / 148 / 5 / 0 / 0 |
| card/playFromTrash | 282 | 92% | 190 / 69 / 23 / 0 / 0 / 0 |
| unit/cantAttack | 269 | 59% | 89 / 95 / 84 / 1 / 0 / 0 |
| card/freePlay | 242 | 84% | 0 / 140 / 100 / 2 / 0 / 0 |
| unit/bottomdeckOwn | 152 | 72% | 74 / 60 / 18 / 0 / 0 / 0 |
| unit/weaken | 141 | 62% | 45 / 49 / 46 / 1 / 0 / 0 |
| unit/call | 99 | 100% | 0 / 37 / 62 / 0 / 0 / 0 |
| card/look | 76 | 100% | 41 / 26 / 9 / 0 / 0 / 0 |
| unit/sacrifice | 71 | 92% | 51 / 13 / 7 / 0 / 0 / 0 |
| yesno/draw | 9 | 100% | 0 / 9 / 0 / 0 / 0 / 0 |
| card/discardForNothing | 5 | 0% | 0 / 4 / 1 / 0 / 0 / 0 |
| mode/foolOnTheHill | 2 | 50% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2392 attacks. Reacted to 867 (deck won 32% (29–36) n=633): stole 292, attackerGone 17, targetGone 498, bothGone 36, noneGone 24. Let 1525 resolve (34% (30–38) n=619): stole 1157, stoleNothing 13, attackerGone 5, targetGone 277, bothGone 71, noneGone 2. Choices: block 503, endReact 1677, play 83, call 426.

## Showdown Dec 1: Alt / Hanako / Jackie (BBG) — 968 games, 49% won, 49003 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Alt Cunningham: Soulkiller Architect | ability | 1525 | 44% (41–48) n=818 | 3052 → 1486 | 51% | 9 / 297 / 1219 | 60% (56–64) n=548 | 36% (29–44) n=152 | 10% (8–14) n=404 |
| Pepe Najarro: Working Doubles | attacked | 1511 | 51% (47–54) n=668 | 1557 → 1349 | 13% | 178 / 617 / 716 | 65% (60–69) n=416 | 52% (46–58) n=237 | 36% (31–42) n=297 |
| Jacked-In Voodoo Boy | attacked | 1326 | 50% (47–54) n=620 | 1307 → 1118 | 14% | 138 / 432 / 756 | 64% (59–68) n=415 | 52% (45–60) n=166 | 25% (20–31) n=253 |
| Jacked-In Voodoo Boy | played | 1265 | 48% (45–52) n=802 | 1678 → 1175 | 30% | 493 / 336 / 436 | 56% (52–60) n=533 | 43% (37–49) n=250 | 15% (10–21) n=156 |
| Pepe Najarro: Working Doubles | played | 1261 | 49% (46–53) n=810 | 1709 → 1238 | 28% | 411 / 443 / 407 | 59% (54–63) n=491 | 45% (40–50) n=320 | 20% (15–26) n=193 |
| Maman Brigitte: Spirit of Death | played | 1155 | 51% (47–54) n=778 | 1691 → 1150 | 32% | 360 / 336 / 459 | 62% (57–66) n=468 | 49% (43–55) n=258 | 26% (21–32) n=224 |
| Hanako Arasaka: Daughter of the Emperor | ability | 1095 | 37% (33–41) n=654 | 2972 → 1095 | 63% | 19 / 270 / 806 | 54% (49–59) n=395 | 30% (23–39) n=132 | 9% (7–13) n=319 |
| Maman Brigitte: Spirit of Death | attacked | 1059 | 55% (51–59) n=579 | 1225 → 977 | 20% | 0 / 437 / 622 | 72% (67–76) n=373 | 66% (58–74) n=143 | 30% (24–36) n=223 |
| Valentino Street Racer | played | 802 | 48% (44–52) n=642 | 1322 → 770 | 42% | 222 / 305 / 275 | 60% (55–65) n=379 | 43% (36–50) n=190 | 16% (10–23) n=127 |
| Alt Cunningham: Soulkiller Architect | called | 769 | 51% (47–54) n=769 | 769 → 769 | 0% | 252 / 381 / 136 | 59% (55–63) n=544 | 38% (31–46) n=150 | 19% (11–29) n=75 |
| Peace Offering | sold | 750 | 47% (43–51) n=592 | 1391 → 750 | 46% | 377 / 160 / 213 | 58% (53–64) n=299 | 47% (41–54) n=215 | 20% (14–27) n=145 |
| Hanako Arasaka: Daughter of the Emperor | called | 736 | 52% (48–55) n=736 | 736 → 736 | 0% | 238 / 368 / 130 | 60% (55–64) n=524 | 40% (32–48) n=134 | 19% (12–29) n=78 |
| Valentino Street Racer | attacked | 735 | 53% (48–58) n=435 | 940 → 693 | 26% | 53 / 266 / 416 | 67% (61–72) n=288 | 55% (46–64) n=114 | 27% (21–35) n=146 |
| Jackie Welles: Pour One Out For Me | called | 725 | 50% (47–54) n=725 | 725 → 725 | 0% | 224 / 370 / 131 | 60% (55–64) n=509 | 40% (32–48) n=135 | 11% (6–20) n=81 |
| Trust No One | sold | 702 | 47% (43–51) n=546 | 1294 → 702 | 46% | 291 / 178 / 233 | 56% (50–62) n=268 | 42% (35–49) n=208 | 26% (19–33) n=141 |

(31 more card uses in the JSON report.)

Legal but never taken: Maman Brigitte: Spirit of Death (reaction, legal in 6 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24536 | 7% | 0 / 1826 / 6271 / 10546 / 5732 / 161 |
| gig/steal | 3954 | 40% | 403 / 940 / 1782 / 820 / 9 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| unit/bottomdeck | 1920 | 84% | 1457 / 325 / 138 / 0 / 0 / 0 |
| card/discard | 1741 | 43% | 257 / 564 / 870 / 49 / 1 / 0 |
| card/search | 1733 | 58% | 0 / 387 / 1346 / 0 / 0 / 0 |
| react | 1507 | 48% | 0 / 900 / 604 / 3 / 0 / 0 |
| gigValue/adjust | 1502 | 26% | 0 / 49 / 332 / 544 / 449 / 128 |
| card/playFromTrash | 1165 | 51% | 345 / 373 / 383 / 64 / 0 / 0 |
| gig/swapGive | 1095 | 33% | 17 / 77 / 539 / 461 / 1 / 0 |
| gig/swapTake | 1095 | 31% | 56 / 144 / 490 / 399 / 6 / 0 |
| mulligan | 968 | 24% | 0 / 968 / 0 / 0 / 0 / 0 |
| yesno/discardFor | 860 | 99% | 0 / 860 / 0 / 0 / 0 / 0 |
| unit/adrenaline | 570 | 62% | 267 / 195 / 108 / 0 / 0 / 0 |
| unit/ready | 518 | 100% | 0 / 345 / 173 / 0 / 0 / 0 |
| mode/mode | 411 | 93% | 0 / 28 / 383 / 0 / 0 / 0 |
| unit/weaken | 399 | 72% | 147 / 132 / 118 / 2 / 0 / 0 |
| gigValue/setGig | 367 | 10% | 0 / 2 / 14 / 30 / 65 / 256 |
| unit/spend | 288 | 65% | 99 / 98 / 90 / 1 / 0 / 0 |
| unit/stealMod | 194 | 66% | 38 / 85 / 71 / 0 / 0 / 0 |
| unit/cantAttack | 110 | 64% | 45 / 39 / 25 / 1 / 0 / 0 |
| unit/sacrifice | 93 | 89% | 69 / 20 / 4 / 0 / 0 / 0 |
| unit/equip | 48 | 69% | 1 / 0 / 31 / 16 / 0 / 0 |
| unit/call | 35 | 100% | 0 / 19 / 16 / 0 / 0 / 0 |
| yesno/draw | 12 | 100% | 0 / 12 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 9 | 44% | 0 / 9 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 1418 attacks. Reacted to 721 (deck won 37% (33–41) n=578): stole 399, stoleNothing 153, attackerGone 3, targetGone 153, bothGone 13. Let 697 resolve (35% (30–40) n=361): stole 500, stoleNothing 2, targetGone 190, bothGone 5. Choices: call 524, endReact 726, play 248, block 9.

## Showdown Dec 1: Jackie / Padre / V (RGG) — 968 games, 59% won, 43424 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Jackie Welles: Mama's Favorite | attacked | 1136 | 55% (51–59) n=629 | 1238 → 1136 | 8% | 0 / 403 / 733 | 72% (68–76) n=388 | 62% (53–70) n=113 | 36% (30–41) n=275 |
| Corpo Security | played | 1003 | 59% (55–63) n=717 | 1902 → 952 | 50% | 418 / 291 / 294 | 71% (67–75) n=458 | 45% (39–52) n=211 | 38% (30–45) n=160 |
| V: Streetkid | attacked | 963 | 52% (48–56) n=578 | 1153 → 963 | 16% | 83 / 256 / 624 | 72% (67–76) n=333 | 49% (41–57) n=135 | 31% (25–37) n=244 |
| Padre: Man of the Cross | ability | 952 | 49% (45–53) n=579 | 2738 → 952 | 65% | 8 / 147 / 797 | 69% (64–73) n=378 | 16% (11–23) n=136 | 16% (12–21) n=238 |
| Peace Offering | sold | 911 | 58% (54–61) n=674 | 1634 → 911 | 44% | 370 / 330 / 211 | 68% (62–72) n=357 | 50% (44–57) n=231 | 43% (37–50) n=201 |
| Memory Relapse | sold | 903 | 58% (54–61) n=669 | 2331 → 903 | 61% | 161 / 344 / 398 | 69% (64–73) n=350 | 54% (46–62) n=157 | 40% (34–46) n=261 |
| MaxTac Squadron | attacked | 897 | 62% (57–66) n=456 | 1098 → 830 | 24% | 113 / 360 / 424 | 76% (71–81) n=264 | 59% (52–67) n=165 | 51% (44–57) n=207 |
| MaxTac AV | attacked | 879 | 71% (66–75) n=363 | 936 → 840 | 10% | 0 / 411 / 468 | 81% (75–85) n=234 | 78% (70–85) n=110 | 61% (54–68) n=183 |
| Sandevistan | sold | 840 | 55% (51–59) n=624 | 1062 → 840 | 21% | 489 / 181 / 170 | 64% (59–69) n=336 | 46% (40–52) n=236 | 42% (34–50) n=137 |
| MaxTac Squadron | played | 838 | 58% (55–62) n=638 | 1733 → 806 | 53% | 375 / 220 / 243 | 70% (64–75) n=317 | 51% (45–57) n=276 | 40% (32–49) n=128 |
| Meredith Stout: Stone Cold Corpo | played | 783 | 57% (53–61) n=601 | 2397 → 763 | 68% | 201 / 206 / 376 | 72% (66–77) n=273 | 53% (47–60) n=216 | 38% (31–44) n=200 |
| Jackie Welles: Mama's Favorite | called | 701 | 61% (57–64) n=701 | 701 → 701 | 0% | 253 / 250 / 198 | 70% (66–75) n=447 | 48% (40–56) n=146 | 37% (29–46) n=108 |
| V: Streetkid | called | 701 | 57% (54–61) n=701 | 701 → 701 | 0% | 252 / 261 / 188 | 67% (63–72) n=433 | 43% (36–51) n=153 | 39% (31–48) n=115 |
| Padre: Man of the Cross | called | 672 | 58% (55–62) n=672 | 672 → 672 | 0% | 272 / 234 / 166 | 68% (63–72) n=429 | 50% (42–58) n=141 | 31% (23–41) n=102 |
| Jackie Welles: Mama's Favorite | Go Solo (self-paid 658) | 658 | 55% (51–59) n=658 | 1240 → 658 | 47% | 0 / 316 / 342 | 69% (63–74) n=313 | 56% (45–66) n=84 | 39% (33–45) n=261 |

(33 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23169 | 6% | 0 / 2156 / 6103 / 9149 / 5690 / 71 |
| gig/steal | 4406 | 37% | 349 / 871 / 2079 / 1090 / 17 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3251 | 60% | 0 / 1942 / 1292 / 17 / 0 / 0 |
| gigValue/setGig | 1068 | 8% | 0 / 2 / 14 / 81 / 255 / 716 |
| mulligan | 968 | 17% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/equip | 949 | 82% | 294 / 310 / 323 / 22 / 0 / 0 |
| unit/ready | 873 | 57% | 350 / 391 / 132 / 0 / 0 / 0 |
| mode/mode | 865 | 59% | 0 / 865 / 0 / 0 / 0 / 0 |
| unit/defeat | 806 | 70% | 416 / 204 / 180 / 6 / 0 / 0 |
| card/search | 645 | 82% | 408 / 131 / 60 / 44 / 2 / 0 |
| unit/spend | 629 | 72% | 367 / 177 / 85 / 0 / 0 / 0 |
| gig/swapGive | 540 | 34% | 0 / 17 / 406 / 116 / 1 / 0 |
| yesno/replaceDefeat | 508 | 11% | 0 / 508 / 0 / 0 / 0 / 0 |
| gig/swapTake | 466 | 53% | 108 / 137 / 129 / 88 / 4 / 0 |
| gigValue/adjust | 158 | 9% | 0 / 7 / 62 / 11 / 31 / 47 |
| card/discard | 131 | 54% | 45 / 30 / 52 / 4 / 0 / 0 |
| unit/sacrifice | 98 | 84% | 67 / 19 / 11 / 1 / 0 / 0 |
| yesno/draw | 13 | 100% | 0 / 13 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 38% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 2777 attacks. Reacted to 1078 (deck won 53% (50–57) n=683): fizzled 31, stole 255, attackerGone 24, targetGone 715, bothGone 51, noneGone 2. Let 1699 resolve (58% (54–62) n=656): stole 1186, stoleNothing 6, attackerGone 12, targetGone 384, bothGone 107, noneGone 4. Choices: call 559, block 716, endReact 1941, ability 35.

## Showdown Dec 1: Smasher / Saburo / V (RRG) — 968 games, 60% won, 40899 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1312 | 63% (59–67) n=574 | 1555 → 1188 | 24% | 150 / 493 / 669 | 80% (75–84) n=287 | 65% (58–71) n=209 | 57% (51–62) n=343 |
| Pepe Najarro: Working Doubles | played | 871 | 60% (56–64) n=645 | 1600 → 855 | 47% | 430 / 218 / 223 | 68% (63–73) n=312 | 59% (53–64) n=289 | 45% (37–52) n=157 |
| V: Streetkid | attacked | 854 | 50% (46–54) n=543 | 1071 → 854 | 20% | 104 / 306 / 444 | 65% (60–70) n=309 | 62% (51–71) n=89 | 33% (27–39) n=252 |
| Meredith Stout: Stone Cold Corpo | attacked | 817 | 64% (60–68) n=457 | 1458 → 768 | 47% | 75 / 243 / 499 | 83% (78–88) n=247 | 56% (47–63) n=144 | 49% (42–56) n=197 |
| Yorinobu Arasaka: Steel Dragon | played | 811 | 63% (60–67) n=654 | 1054 → 811 | 23% | 0 / 327 / 484 | 85% (79–89) n=240 | 71% (61–79) n=86 | 50% (45–55) n=386 |
| Animals Wrecker | attacked | 773 | 74% (69–78) n=373 | 751 → 717 | 5% | 0 / 220 / 553 | 92% (88–95) n=192 | 89% (80–94) n=75 | 64% (58–70) n=244 |
| MaxTac AV | attacked | 770 | 69% (64–73) n=368 | 876 → 748 | 15% | 0 / 389 / 381 | 83% (78–88) n=214 | 69% (60–77) n=101 | 58% (51–65) n=206 |
| V: Streetkid | called | 747 | 60% (57–64) n=747 | 747 → 747 | 0% | 326 / 239 / 182 | 68% (64–72) n=504 | 43% (35–52) n=121 | 45% (37–54) n=122 |
| Adam Smasher: Ender of Legends | called | 744 | 59% (55–62) n=744 | 744 → 744 | 0% | 276 / 286 / 182 | 67% (63–71) n=500 | 49% (40–58) n=115 | 36% (28–44) n=129 |
| Peace Offering | sold | 743 | 58% (54–62) n=569 | 1789 → 743 | 58% | 247 / 307 / 189 | 66% (60–71) n=266 | 48% (41–56) n=165 | 50% (44–56) n=226 |
| Meredith Stout: Stone Cold Corpo | played | 727 | 58% (54–62) n=574 | 2003 → 716 | 64% | 320 / 202 / 205 | 69% (63–75) n=238 | 49% (43–55) n=250 | 48% (40–56) n=155 |
| Yorinobu Arasaka: Steel Dragon | attacked | 716 | 73% (68–76) n=463 | 727 → 681 | 6% | 0 / 0 / 716 | 93% (89–96) n=210 | 85% (77–91) n=96 | 57% (51–62) n=265 |
| Saburo Arasaka: Stubborn Patriarch | called | 714 | 61% (57–64) n=714 | 714 → 714 | 0% | 262 / 278 / 174 | 67% (63–71) n=480 | 49% (39–59) n=100 | 45% (37–53) n=134 |
| Industrial Assembly | sold | 701 | 56% (52–60) n=549 | 1676 → 701 | 58% | 190 / 326 / 185 | 66% (59–72) n=217 | 56% (49–63) n=177 | 47% (40–53) n=231 |
| Memory Relapse | sold | 689 | 63% (59–67) n=546 | 2451 → 689 | 72% | 80 / 279 / 330 | 80% (74–85) n=208 | 70% (60–78) n=96 | 50% (45–56) n=303 |

(34 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22847 | 8% | 0 / 2167 / 6098 / 8940 / 5545 / 97 |
| gig/steal | 5338 | 30% | 302 / 807 / 2397 / 1812 / 20 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2216 | 67% | 0 / 1538 / 669 / 9 / 0 / 0 |
| unit/defeat | 1039 | 64% | 368 / 304 / 349 / 18 / 0 / 0 |
| mulligan | 968 | 24% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 900 | 63% | 304 / 269 / 268 / 55 / 4 / 0 |
| card/playFree | 774 | 61% | 0 / 239 / 511 / 24 / 0 / 0 |
| unit/equip | 639 | 87% | 119 / 205 / 285 / 30 / 0 / 0 |
| gig/swapGive | 527 | 29% | 0 / 14 / 410 / 101 / 2 / 0 |
| gig/swapTake | 415 | 52% | 91 / 139 / 115 / 69 / 1 / 0 |
| gigValue/adjust | 345 | 8% | 0 / 12 / 138 / 12 / 85 / 98 |
| unit/spend | 311 | 66% | 122 / 126 / 63 / 0 / 0 / 0 |
| unit/ready | 236 | 94% | 0 / 204 / 32 / 0 / 0 / 0 |
| gigValue/setGig | 228 | 11% | 0 / 0 / 4 / 18 / 45 / 161 |
| unit/sacrifice | 101 | 85% | 64 / 29 / 8 / 0 / 0 / 0 |
| card/discard | 86 | 58% | 23 / 25 / 36 / 2 / 0 / 0 |
| unit/pump | 46 | 76% | 17 / 20 / 9 / 0 / 0 / 0 |
| yesno/draw | 5 | 100% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 4 | 50% | 0 / 4 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2038 attacks. Reacted to 681 (deck won 52% (48–56) n=521): stole 304, stoleNothing 1, attackerGone 35, targetGone 284, bothGone 55, noneGone 2. Let 1357 resolve (59% (55–63) n=602): stole 1002, stoleNothing 13, attackerGone 6, targetGone 279, bothGone 56, noneGone 1. Choices: endReact 1475, call 424, block 273, play 44.

## Showdown Nov 29: Dexter / Jackie / Padre (RGG) — 968 games, 61% won, 45984 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| MaxTac AV | attacked | 1455 | 67% (62–70) n=523 | 1427 → 1320 | 7% | 0 / 653 / 802 | 81% (77–85) n=329 | 67% (59–73) n=165 | 59% (53–64) n=288 |
| Jackie Welles: Mama's Favorite | attacked | 1241 | 57% (53–60) n=686 | 1348 → 1241 | 8% | 0 / 441 / 800 | 73% (69–77) n=417 | 55% (46–64) n=120 | 40% (34–45) n=331 |
| Pepe Najarro: Working Doubles | attacked | 969 | 66% (61–70) n=419 | 1084 → 937 | 14% | 115 / 384 / 470 | 79% (74–84) n=252 | 61% (53–68) n=158 | 54% (47–61) n=195 |
| MaxTac AV | played | 844 | 63% (59–66) n=630 | 1239 → 844 | 32% | 381 / 231 / 232 | 74% (70–79) n=359 | 53% (46–59) n=210 | 42% (35–49) n=167 |
| Dexter DeShawn: Off the Grid | ability | 824 | 54% (49–58) n=577 | 2798 → 824 | 71% | 27 / 109 / 688 | 75% (70–79) n=378 | 27% (20–35) n=116 | 13% (9–18) n=190 |
| Padre: Man of the Cross | ability | 824 | 50% (45–54) n=548 | 2835 → 824 | 71% | 15 / 118 / 691 | 70% (65–74) n=342 | 24% (17–32) n=114 | 16% (12–21) n=214 |
| Sandevistan | sold | 771 | 61% (57–65) n=591 | 1229 → 771 | 37% | 409 / 206 / 156 | 68% (62–73) n=316 | 58% (51–64) n=206 | 48% (40–56) n=155 |
| MaxTac Squadron | attacked | 766 | 63% (58–68) n=375 | 932 → 733 | 21% | 84 / 289 / 393 | 77% (71–82) n=218 | 67% (59–74) n=141 | 54% (47–61) n=190 |
| Dexter DeShawn: Off the Grid | called | 738 | 62% (58–65) n=738 | 738 → 738 | 0% | 269 / 289 / 180 | 71% (66–75) n=455 | 48% (40–56) n=153 | 46% (38–55) n=130 |
| Jackie Welles: Mama's Favorite | called | 736 | 61% (58–65) n=736 | 736 → 736 | 0% | 260 / 295 / 181 | 71% (67–75) n=420 | 47% (39–55) n=160 | 49% (41–56) n=156 |
| Jackie Welles: Mama's Favorite | Go Solo (self-paid 711) | 711 | 56% (53–60) n=711 | 1266 → 711 | 44% | 0 / 376 / 335 | 69% (63–74) n=313 | 57% (47–67) n=91 | 44% (38–49) n=307 |
| Padre: Man of the Cross | called | 707 | 62% (58–65) n=707 | 707 → 707 | 0% | 308 / 229 / 170 | 69% (64–73) n=432 | 51% (44–59) n=160 | 48% (39–57) n=115 |
| Johnny Silverhand: Never Stop Fighting | attacked | 664 | 77% (71–81) n=261 | 465 → 436 | 6% | 0 / 151 / 513 | 91% (86–95) n=163 | 88% (76–94) n=56 | 63% (55–71) n=130 |
| Memory Relapse | sold | 656 | 64% (60–68) n=540 | 2203 → 656 | 70% | 93 / 311 / 252 | 74% (68–79) n=254 | 61% (52–69) n=118 | 53% (46–59) n=225 |
| Corpo Security | played | 639 | 61% (57–65) n=550 | 1246 → 625 | 50% | 308 / 136 / 195 | 71% (66–76) n=324 | 48% (40–56) n=159 | 41% (32–50) n=108 |

(40 more card uses in the JSON report.)

Legal but never taken: Jackie Welles: Mama's Favorite (Legend play, legal in 1267 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23569 | 7% | 0 / 2094 / 6381 / 9586 / 5409 / 99 |
| gig/steal | 4637 | 34% | 336 / 854 / 2198 / 1233 / 16 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2624 | 61% | 0 / 1703 / 902 / 19 / 0 / 0 |
| mode/mode | 1774 | 67% | 0 / 1774 / 0 / 0 / 0 / 0 |
| unit/ready | 1376 | 67% | 216 / 632 / 522 / 6 / 0 / 0 |
| unit/equip | 1160 | 80% | 247 / 326 / 543 / 44 / 0 / 0 |
| mulligan | 968 | 28% | 0 / 968 / 0 / 0 / 0 / 0 |
| gig/swapGive | 840 | 31% | 0 / 28 / 608 / 203 / 1 / 0 |
| gigValue/adjust | 824 | 10% | 0 / 1 / 14 / 37 / 566 / 206 |
| gigValue/setGig | 808 | 5% | 1 / 4 / 3 / 57 / 199 / 544 |
| unit/spend | 691 | 73% | 398 / 215 / 78 / 0 / 0 / 0 |
| gig/swapTake | 679 | 51% | 151 / 181 / 242 / 100 / 5 / 0 |
| unit/pump | 672 | 54% | 199 / 252 / 218 / 3 / 0 / 0 |
| unit/defeat | 657 | 60% | 243 / 179 / 231 / 4 / 0 / 0 |
| yesno/replaceDefeat | 350 | 22% | 0 / 350 / 0 / 0 / 0 / 0 |
| card/discard | 246 | 49% | 74 / 54 / 115 / 3 / 0 / 0 |
| unit/sacrifice | 111 | 82% | 73 / 27 / 11 / 0 / 0 / 0 |
| card/search | 66 | 58% | 0 / 22 / 36 / 8 / 0 / 0 |
| card/defeat | 34 | 85% | 28 / 5 / 1 / 0 / 0 / 0 |
| yesno/draw | 16 | 100% | 0 / 16 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 71% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 2332 attacks. Reacted to 863 (deck won 55% (51–58) n=619): fizzled 18, stole 291, stoleNothing 2, attackerGone 67, targetGone 431, bothGone 53, noneGone 1. Let 1469 resolve (62% (58–65) n=601): stole 1132, stoleNothing 14, attackerGone 11, targetGone 227, bothGone 83, noneGone 2. Choices: endReact 1609, call 488, block 467, play 41, ability 19.

## Showdown Nov 29: Smasher / Saburo / V (RRG) — 968 games, 57% won, 40013 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1316 | 61% (57–65) n=573 | 1625 → 1197 | 26% | 132 / 501 / 683 | 81% (76–85) n=283 | 60% (53–66) n=197 | 53% (48–58) n=360 |
| Animals Wrecker | attacked | 1215 | 71% (67–74) n=532 | 1159 → 1095 | 6% | 0 / 330 / 885 | 90% (86–93) n=240 | 83% (76–89) n=120 | 65% (61–70) n=379 |
| 6th Street Recruits | attacked | 940 | 61% (57–66) n=462 | 1206 → 895 | 26% | 91 / 376 / 473 | 74% (68–79) n=219 | 60% (52–68) n=136 | 55% (50–61) n=295 |
| Animals Wrecker | played | 862 | 63% (59–67) n=662 | 1216 → 862 | 29% | 0 / 623 / 239 | 68% (62–74) n=252 | 66% (58–73) n=140 | 59% (54–64) n=369 |
| V: Streetkid | attacked | 832 | 42% (38–46) n=518 | 1031 → 832 | 19% | 120 / 298 / 414 | 53% (48–59) n=296 | 49% (39–60) n=83 | 31% (26–38) n=242 |
| Yorinobu Arasaka: Steel Dragon | played | 822 | 60% (56–64) n=644 | 1053 → 822 | 22% | 0 / 320 / 502 | 77% (71–83) n=194 | 65% (55–73) n=96 | 52% (47–57) n=420 |
| Pepe Najarro: Working Doubles | played | 817 | 58% (54–62) n=628 | 1565 → 809 | 48% | 461 / 170 / 186 | 65% (60–70) n=311 | 58% (52–63) n=277 | 42% (34–50) n=129 |
| V: Streetkid | called | 758 | 55% (52–59) n=758 | 758 → 758 | 0% | 388 / 216 / 154 | 60% (56–64) n=498 | 49% (40–57) n=131 | 43% (35–52) n=129 |
| Adam Smasher: Ender of Legends | called | 739 | 57% (53–60) n=739 | 739 → 739 | 0% | 320 / 216 / 203 | 63% (59–67) n=499 | 47% (38–56) n=118 | 39% (30–47) n=122 |
| Saburo Arasaka: Stubborn Patriarch | called | 736 | 55% (52–59) n=736 | 736 → 736 | 0% | 336 / 235 / 165 | 62% (58–66) n=492 | 44% (36–53) n=122 | 39% (31–48) n=122 |
| Memory Relapse | sold | 724 | 59% (55–63) n=566 | 2313 → 724 | 69% | 106 / 303 / 315 | 65% (59–71) n=222 | 66% (57–73) n=122 | 54% (48–59) n=299 |
| Mantis Blades | sold | 701 | 55% (51–59) n=575 | 1005 → 701 | 30% | 442 / 107 / 152 | 60% (54–66) n=267 | 52% (46–59) n=229 | 46% (38–54) n=144 |
| Yorinobu Arasaka: Steel Dragon | attacked | 693 | 72% (67–76) n=441 | 707 → 654 | 7% | 0 / 0 / 693 | 96% (92–98) n=197 | 83% (74–90) n=78 | 61% (56–67) n=285 |
| Industrial Assembly | sold | 692 | 57% (53–61) n=550 | 1508 → 692 | 54% | 196 / 286 / 210 | 58% (51–64) n=203 | 60% (52–67) n=164 | 52% (46–58) n=261 |
| Bonnie and Clyde | sold | 681 | 58% (54–62) n=534 | 2609 → 681 | 74% | 78 / 267 / 336 | 66% (59–72) n=203 | 62% (53–71) n=101 | 50% (45–56) n=297 |

(36 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22852 | 8% | 0 / 2054 / 6289 / 8952 / 5391 / 166 |
| gig/steal | 5816 | 30% | 360 / 772 / 2489 / 2178 / 17 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 1831 | 62% | 0 / 1236 / 586 / 9 / 0 / 0 |
| unit/defeat | 1067 | 68% | 380 / 333 / 336 / 18 / 0 / 0 |
| mulligan | 968 | 22% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 816 | 68% | 347 / 277 / 157 / 34 / 1 / 0 |
| card/playFree | 800 | 57% | 0 / 222 / 539 / 39 / 0 / 0 |
| unit/equip | 592 | 90% | 113 / 168 / 272 / 39 / 0 / 0 |
| gigValue/adjust | 578 | 4% | 0 / 10 / 145 / 26 / 97 / 300 |
| unit/ready | 290 | 91% | 0 / 233 / 57 / 0 / 0 / 0 |
| unit/spend | 269 | 71% | 144 / 79 / 45 / 1 / 0 / 0 |
| unit/sacrifice | 100 | 91% | 75 / 17 / 8 / 0 / 0 / 0 |
| card/discard | 74 | 51% | 18 / 19 / 34 / 3 / 0 / 0 |
| card/defeat | 34 | 94% | 26 / 5 / 3 / 0 / 0 / 0 |
| unit/pump | 31 | 55% | 10 / 12 / 9 / 0 / 0 / 0 |
| yesno/draw | 10 | 100% | 0 / 10 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 57% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 6 | 17% | 0 / 6 / 0 / 0 / 0 / 0 |

Reaction windows: 1702 attacks. Reacted to 642 (deck won 54% (50–58) n=491): stole 346, attackerGone 39, targetGone 226, bothGone 31. Let 1060 resolve (55% (51–60) n=485): stole 775, stoleNothing 10, attackerGone 4, targetGone 225, bothGone 45, noneGone 1. Choices: endReact 1142, call 438, block 211, play 40.

## Showdown Nov 30: River / Rogue / V (BYY) — 968 games, 46% won, 41910 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| V: Corporate Exile | attacked | 1795 | 46% (43–50) n=867 | 1984 → 1795 | 10% | 199 / 757 / 839 | 57% (53–61) n=585 | 48% (41–55) n=208 | 34% (29–40) n=316 |
| Rogue Amendiares: Preem Solo | attacked | 933 | 43% (39–47) n=669 | 1014 → 933 | 8% | 0 / 68 / 865 | 63% (58–68) n=349 | 54% (46–63) n=134 | 17% (13–22) n=278 |
| V: Corporate Exile | Go Solo (self-paid 891) | 891 | 46% (43–49) n=891 | 1081 → 891 | 18% | 222 / 458 / 211 | 55% (51–59) n=507 | 34% (27–41) n=188 | 33% (27–40) n=196 |
| Augmented Negotiators | played | 880 | 46% (42–50) n=648 | 2149 → 809 | 62% | 174 / 325 / 381 | 57% (51–62) n=351 | 35% (29–42) n=212 | 32% (26–39) n=185 |
| Psycho Squad | attacked | 867 | 53% (48–58) n=400 | 985 → 829 | 16% | 105 / 357 / 405 | 63% (57–68) n=255 | 57% (49–65) n=147 | 44% (37–51) n=171 |
| V: Corporate Exile | called | 836 | 46% (43–50) n=836 | 836 → 836 | 0% | 437 / 273 / 126 | 54% (50–58) n=551 | 33% (26–40) n=190 | 31% (22–40) n=95 |
| Reboot Optics | sold | 805 | 44% (40–48) n=593 | 1640 → 805 | 51% | 295 / 273 / 237 | 54% (48–59) n=328 | 40% (33–46) n=200 | 30% (24–37) n=166 |
| Rogue Amendiares: Preem Solo | called | 795 | 46% (43–50) n=795 | 795 → 795 | 0% | 335 / 321 / 139 | 51% (47–55) n=542 | 37% (30–44) n=168 | 34% (25–45) n=85 |
| River Ward: Detective on the Hunt | called | 791 | 46% (42–49) n=791 | 791 → 791 | 0% | 358 / 308 / 125 | 52% (48–57) n=551 | 31% (25–39) n=156 | 27% (19–38) n=84 |
| Safety Override | sold | 789 | 45% (41–49) n=606 | 1571 → 789 | 50% | 298 / 262 / 229 | 54% (49–59) n=331 | 39% (32–45) n=205 | 28% (21–35) n=151 |
| River Ward: Detective on the Hunt | ability | 728 | 45% (40–49) n=519 | 3267 → 728 | 78% | 55 / 213 / 460 | 57% (52–62) n=356 | 25% (17–34) n=102 | 18% (12–24) n=148 |
| Dexter DeShawn: One Last Chance | attacked | 713 | 47% (42–52) n=380 | 971 → 681 | 30% | 64 / 286 / 363 | 62% (56–68) n=223 | 48% (39–57) n=125 | 33% (26–40) n=162 |
| Rogue Amendiares: Preem Solo | Go Solo (self-paid 698) | 698 | 42% (39–46) n=698 | 1418 → 698 | 51% | 0 / 81 / 617 | 59% (54–64) n=350 | 45% (35–56) n=82 | 19% (15–24) n=266 |
| Zetatech Faceplate | sold | 677 | 46% (42–50) n=548 | 1992 → 677 | 66% | 109 / 311 / 257 | 52% (47–58) n=306 | 46% (37–55) n=113 | 31% (25–38) n=188 |
| Dying Night: V's Pistol | sold | 673 | 43% (39–47) n=531 | 1445 → 673 | 53% | 311 / 202 / 160 | 51% (45–57) n=276 | 38% (31–45) n=194 | 37% (29–46) n=119 |

(41 more card uses in the JSON report.)

Legal but never taken: Reboot Optics (played, legal in 1698 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23481 | 8% | 0 / 2052 / 6284 / 9774 / 5270 / 101 |
| gig/steal | 4499 | 41% | 569 / 922 / 1905 / 1086 / 17 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3750 | 64% | 0 / 2165 / 1535 / 50 / 0 / 0 |
| gigValue/adjust | 2215 | 11% | 0 / 0 / 171 / 482 / 1289 / 273 |
| unit/equip | 1104 | 82% | 217 / 396 / 477 / 14 / 0 / 0 |
| mulligan | 968 | 16% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/discard | 478 | 52% | 42 / 181 / 226 / 29 / 0 / 0 |
| card/playFree | 345 | 94% | 281 / 57 / 7 / 0 / 0 / 0 |
| card/trash | 296 | 54% | 0 / 296 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 290 | 56% | 120 / 115 / 55 / 0 / 0 / 0 |
| unit/spend | 179 | 76% | 111 / 44 / 23 / 1 / 0 / 0 |
| unit/bottomdeck | 151 | 43% | 19 / 38 / 82 / 12 / 0 / 0 |
| unit/defeat | 115 | 100% | 107 / 7 / 1 / 0 / 0 / 0 |
| unit/protect | 85 | 54% | 18 / 45 / 22 / 0 / 0 / 0 |
| yesno/trashTop | 60 | 53% | 0 / 60 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 8 | 0% | 0 / 8 / 0 / 0 / 0 / 0 |
| yesno/draw | 8 | 100% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 6 | 67% | 0 / 6 / 0 / 0 / 0 / 0 |

Reaction windows: 3245 attacks. Reacted to 1071 (deck won 42% (39–46) n=684): stole 249, attackerGone 36, targetGone 635, bothGone 98, noneGone 53. Let 2174 resolve (43% (40–47) n=750): stole 1528, stoleNothing 11, attackerGone 6, targetGone 548, bothGone 80, noneGone 1. Choices: endReact 2418, block 730, ability 109, play 155, call 338.

## Showdown week Dec 3 #1: Smasher / V / Padre (RRG) — 968 games, 61% won, 45323 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1399 | 65% (61–68) n=613 | 1629 → 1272 | 22% | 112 / 575 / 712 | 82% (77–86) n=307 | 67% (60–74) n=187 | 59% (54–63) n=399 |
| Animals Wrecker | attacked | 1236 | 74% (70–78) n=517 | 1177 → 1110 | 6% | 0 / 331 / 905 | 91% (86–94) n=239 | 85% (77–90) n=125 | 70% (66–75) n=385 |
| Synapse Burnout | sold | 937 | 60% (57–64) n=691 | 1345 → 937 | 30% | 511 / 221 / 205 | 70% (65–74) n=345 | 54% (47–60) n=252 | 51% (45–58) n=215 |
| Pepe Najarro: Working Doubles | played | 908 | 63% (59–67) n=664 | 1695 → 895 | 47% | 504 / 174 / 230 | 73% (68–77) n=329 | 57% (51–63) n=278 | 49% (41–56) n=170 |
| Peace Offering | sold | 881 | 61% (58–65) n=665 | 1730 → 881 | 49% | 365 / 320 / 196 | 69% (64–74) n=284 | 55% (49–62) n=223 | 56% (50–61) n=278 |
| 6th Street Recruits | attacked | 862 | 65% (60–69) n=420 | 1076 → 827 | 23% | 68 / 365 / 429 | 83% (77–87) n=205 | 61% (53–69) n=129 | 62% (56–68) n=251 |
| Animals Wrecker | played | 837 | 68% (64–71) n=635 | 1298 → 837 | 36% | 0 / 594 / 243 | 76% (70–81) n=240 | 65% (56–72) n=130 | 64% (59–69) n=351 |
| V: Streetkid | attacked | 834 | 52% (48–56) n=519 | 1027 → 834 | 19% | 117 / 252 / 465 | 67% (61–72) n=311 | 60% (50–69) n=95 | 34% (28–41) n=215 |
| Yorinobu Arasaka: Steel Dragon | played | 833 | 63% (59–67) n=636 | 1125 → 833 | 26% | 0 / 327 / 506 | 76% (70–81) n=217 | 57% (48–66) n=107 | 56% (51–61) n=399 |
| Yorinobu Arasaka: Steel Dragon | attacked | 805 | 71% (67–75) n=455 | 815 → 735 | 10% | 0 / 0 / 805 | 94% (90–96) n=260 | 84% (76–90) n=95 | 54% (48–60) n=242 |
| Memory Relapse | sold | 797 | 62% (58–66) n=609 | 2516 → 797 | 68% | 89 / 331 / 377 | 72% (66–78) n=243 | 62% (53–70) n=123 | 55% (49–60) n=332 |
| Padre: Man of the Cross | ability | 768 | 53% (49–57) n=551 | 3220 → 768 | 76% | 12 / 142 / 614 | 75% (70–79) n=324 | 35% (26–45) n=100 | 24% (18–30) n=225 |
| Adam Smasher: Ender of Legends | called | 737 | 63% (60–67) n=737 | 737 → 737 | 0% | 306 / 231 / 200 | 71% (66–74) n=479 | 54% (45–62) n=123 | 46% (38–54) n=135 |
| Industrial Assembly | sold | 725 | 58% (54–62) n=571 | 1556 → 725 | 53% | 227 / 291 / 207 | 63% (57–70) n=216 | 57% (50–64) n=185 | 56% (49–62) n=252 |
| Bonnie and Clyde | sold | 716 | 60% (56–64) n=549 | 2800 → 716 | 74% | 82 / 263 / 371 | 65% (59–71) n=242 | 61% (52–70) n=114 | 52% (46–58) n=272 |

(28 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24921 | 9% | 0 / 2011 / 6556 / 8885 / 7162 / 307 |
| gig/steal | 5604 | 30% | 288 / 737 / 2536 / 2008 / 35 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2484 | 62% | 0 / 1662 / 817 / 5 / 0 / 0 |
| unit/defeat | 1054 | 66% | 395 / 274 / 361 / 24 / 0 / 0 |
| mulligan | 968 | 17% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 956 | 61% | 314 / 281 / 285 / 72 / 4 / 0 |
| mode/mode | 903 | 55% | 0 / 903 / 0 / 0 / 0 / 0 |
| gigValue/setGig | 899 | 9% | 0 / 3 / 16 / 86 / 240 / 554 |
| card/playFree | 798 | 62% | 0 / 166 / 559 / 73 / 0 / 0 |
| unit/spend | 690 | 78% | 436 / 178 / 73 / 3 / 0 / 0 |
| unit/equip | 553 | 84% | 84 / 180 / 252 / 37 / 0 / 0 |
| gigValue/adjust | 546 | 6% | 0 / 18 / 150 / 18 / 81 / 279 |
| unit/adrenaline | 429 | 69% | 222 / 139 / 68 / 0 / 0 / 0 |
| unit/ready | 379 | 94% | 0 / 313 / 66 / 0 / 0 / 0 |
| unit/sacrifice | 118 | 85% | 77 / 19 / 22 / 0 / 0 / 0 |
| unit/pump | 66 | 73% | 29 / 20 / 17 / 0 / 0 / 0 |
| card/discard | 63 | 56% | 10 / 16 / 34 / 3 / 0 / 0 |
| yesno/draw | 11 | 100% | 0 / 11 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 5 | 0% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 4 | 0% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 2292 attacks. Reacted to 870 (deck won 54% (50–58) n=614): stole 435, attackerGone 63, targetGone 326, bothGone 46. Let 1422 resolve (58% (54–62) n=577): stole 957, stoleNothing 9, attackerGone 12, targetGone 393, bothGone 51. Choices: call 585, endReact 1544, play 65, block 290.

## Showdown week Dec 3 #10: Smasher / V / Padre (RRG) — 968 games, 58% won, 44825 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1424 | 62% (58–66) n=595 | 1651 → 1301 | 21% | 130 / 570 / 724 | 79% (74–83) n=320 | 63% (56–69) n=206 | 57% (52–62) n=362 |
| Animals Wrecker | attacked | 1253 | 66% (62–70) n=552 | 1212 → 1149 | 5% | 0 / 339 / 914 | 90% (85–93) n=242 | 82% (75–88) n=130 | 61% (56–66) n=415 |
| V: Streetkid | attacked | 940 | 48% (44–52) n=540 | 1121 → 940 | 16% | 113 / 313 / 514 | 64% (58–69) n=298 | 55% (45–65) n=92 | 34% (28–40) n=255 |
| 6th Street Recruits | attacked | 908 | 61% (56–66) n=442 | 1122 → 868 | 23% | 81 / 332 / 495 | 80% (75–85) n=215 | 66% (58–73) n=151 | 55% (49–61) n=266 |
| Animals Wrecker | played | 872 | 62% (58–65) n=656 | 1304 → 872 | 33% | 0 / 605 / 267 | 67% (61–73) n=249 | 63% (55–71) n=142 | 54% (49–59) n=366 |
| Pepe Najarro: Working Doubles | played | 866 | 60% (56–63) n=648 | 1615 → 855 | 47% | 476 / 189 / 201 | 71% (66–76) n=310 | 54% (48–59) n=282 | 45% (38–53) n=155 |
| Yorinobu Arasaka: Steel Dragon | played | 844 | 62% (59–66) n=640 | 1081 → 844 | 22% | 0 / 323 / 521 | 78% (72–83) n=210 | 66% (56–75) n=89 | 53% (49–58) n=408 |
| Yorinobu Arasaka: Steel Dragon | attacked | 816 | 70% (66–74) n=464 | 826 → 747 | 10% | 0 / 0 / 816 | 92% (88–94) n=252 | 82% (73–89) n=90 | 56% (50–62) n=275 |
| Padre: Man of the Cross | ability | 752 | 51% (46–55) n=544 | 3165 → 752 | 76% | 11 / 137 / 604 | 74% (69–79) n=309 | 24% (17–34) n=95 | 23% (18–29) n=238 |
| Industrial Assembly | sold | 738 | 58% (54–62) n=564 | 1654 → 738 | 55% | 235 / 283 / 220 | 68% (61–74) n=207 | 54% (47–61) n=196 | 50% (43–56) n=244 |
| Memory Relapse | sold | 729 | 59% (55–63) n=570 | 2569 → 729 | 72% | 76 / 312 / 341 | 69% (62–75) n=209 | 67% (58–75) n=119 | 51% (46–57) n=317 |
| Adam Smasher: Ender of Legends | called | 721 | 60% (56–63) n=721 | 721 → 721 | 0% | 320 / 208 / 193 | 68% (63–72) n=493 | 43% (34–51) n=120 | 42% (33–51) n=108 |
| Mantis Blades | sold | 706 | 58% (53–61) n=584 | 1030 → 706 | 31% | 442 / 97 / 167 | 66% (60–71) n=273 | 54% (48–61) n=230 | 47% (40–55) n=150 |
| V: Streetkid | called | 705 | 58% (54–61) n=705 | 705 → 705 | 0% | 344 / 209 / 152 | 65% (60–69) n=444 | 39% (31–48) n=119 | 51% (43–59) n=142 |
| Padre: Man of the Cross | called | 647 | 61% (57–65) n=647 | 647 → 647 | 0% | 336 / 187 / 124 | 73% (68–77) n=421 | 43% (34–52) n=110 | 35% (27–44) n=116 |

(37 more card uses in the JSON report.)

Legal but never taken: Maelstrom Zealots (reaction, legal in 5 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24819 | 9% | 0 / 1991 / 6450 / 8952 / 7137 / 289 |
| gig/steal | 5496 | 29% | 290 / 737 / 2357 / 2086 / 26 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2162 | 58% | 0 / 1396 / 754 / 12 / 0 / 0 |
| unit/defeat | 1150 | 64% | 382 / 378 / 369 / 21 / 0 / 0 |
| mulligan | 968 | 20% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 890 | 62% | 330 / 294 / 222 / 43 / 1 / 0 |
| mode/mode | 889 | 54% | 0 / 889 / 0 / 0 / 0 / 0 |
| gigValue/setGig | 884 | 10% | 0 / 1 / 15 / 80 / 240 / 548 |
| card/playFree | 809 | 59% | 0 / 185 / 594 / 30 / 0 / 0 |
| unit/spend | 760 | 79% | 467 / 196 / 96 / 1 / 0 / 0 |
| unit/equip | 666 | 85% | 103 / 198 / 303 / 62 / 0 / 0 |
| gigValue/adjust | 563 | 8% | 0 / 24 / 139 / 24 / 97 / 279 |
| unit/ready | 379 | 94% | 0 / 311 / 68 / 0 / 0 / 0 |
| unit/adrenaline | 192 | 75% | 107 / 66 / 19 / 0 / 0 / 0 |
| unit/sacrifice | 110 | 81% | 64 / 24 / 22 / 0 / 0 / 0 |
| card/discard | 77 | 39% | 16 / 14 / 43 / 4 / 0 / 0 |
| unit/pump | 67 | 66% | 20 / 24 / 23 / 0 / 0 / 0 |
| card/defeat | 47 | 96% | 41 / 4 / 2 / 0 / 0 / 0 |
| yesno/draw | 13 | 100% | 0 / 13 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 6 | 67% | 0 / 6 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 6 | 0% | 0 / 6 / 0 / 0 / 0 / 0 |

Reaction windows: 1991 attacks. Reacted to 842 (deck won 51% (47–55) n=589): stole 437, attackerGone 46, targetGone 313, bothGone 45, noneGone 1. Let 1149 resolve (57% (52–61) n=521): stole 818, stoleNothing 10, attackerGone 7, targetGone 261, bothGone 53. Choices: call 622, play 75, block 220, endReact 1245.

## Showdown week Dec 3 #11: Smasher / River / Viktor (RYY) — 968 games, 55% won, 44901 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Johnny Silverhand: Never Stop Fighting | attacked | 1279 | 70% (66–74) n=492 | 924 → 861 | 7% | 0 / 258 / 1021 | 87% (83–90) n=298 | 75% (66–82) n=119 | 56% (49–61) n=254 |
| Mandibular Upgrade | sold | 1134 | 53% (50–57) n=754 | 1310 → 1134 | 13% | 558 / 289 / 287 | 63% (58–68) n=417 | 48% (43–54) n=286 | 34% (28–41) n=201 |
| Meredith Stout: Stone Cold Corpo | played | 1019 | 56% (52–60) n=713 | 1844 → 999 | 46% | 312 / 381 / 326 | 65% (60–70) n=371 | 49% (42–55) n=251 | 44% (37–50) n=216 |
| Johnny Silverhand: Never Stop Fighting | played | 881 | 60% (56–63) n=677 | 1562 → 881 | 44% | 0 / 513 / 368 | 74% (69–78) n=358 | 58% (49–66) n=118 | 41% (36–47) n=292 |
| Zetatech Faceplate | sold | 867 | 58% (54–62) n=636 | 2497 → 867 | 65% | 126 / 393 / 348 | 73% (68–78) n=306 | 49% (41–57) n=161 | 42% (36–48) n=264 |
| Secondhand Bombus | played | 856 | 51% (47–55) n=632 | 2529 → 812 | 68% | 129 / 401 / 326 | 62% (57–67) n=391 | 37% (30–45) n=146 | 28% (22–35) n=175 |
| Meredith Stout: Stone Cold Corpo | attacked | 822 | 60% (56–65) n=435 | 1203 → 776 | 35% | 64 / 299 / 459 | 73% (68–78) n=281 | 54% (46–62) n=143 | 41% (33–49) n=142 |
| Dexter DeShawn: One Last Chance | attacked | 802 | 61% (56–66) n=385 | 985 → 777 | 21% | 100 / 358 / 344 | 74% (67–79) n=200 | 56% (48–64) n=149 | 54% (47–61) n=185 |
| Adam Smasher: Ender of Legends | called | 788 | 54% (51–58) n=788 | 788 → 788 | 0% | 335 / 257 / 196 | 65% (61–69) n=492 | 39% (32–46) n=181 | 32% (24–41) n=115 |
| Adam Smasher: Ender of Legends | attacked | 776 | 52% (48–56) n=592 | 834 → 776 | 7% | 0 / 1 / 775 | 85% (81–89) n=271 | 69% (59–78) n=91 | 20% (15–24) n=302 |
| River Ward: Detective on the Hunt | called | 762 | 55% (52–59) n=762 | 762 → 762 | 0% | 340 / 266 / 156 | 66% (62–70) n=488 | 41% (34–49) n=165 | 28% (21–38) n=109 |
| Viktor Vektor: Sit Down and Relax | called | 741 | 53% (50–57) n=741 | 741 → 741 | 0% | 352 / 265 / 124 | 62% (57–66) n=473 | 41% (34–49) n=166 | 34% (26–44) n=102 |
| River Ward: Detective on the Hunt | ability | 726 | 53% (48–57) n=500 | 2907 → 726 | 75% | 44 / 225 / 457 | 70% (65–75) n=310 | 32% (24–42) n=97 | 28% (22–35) n=191 |
| Mantis Blades | sold | 713 | 52% (48–56) n=560 | 1452 → 713 | 51% | 349 / 159 / 205 | 64% (58–69) n=285 | 47% (40–54) n=190 | 34% (27–42) n=153 |
| Dexter DeShawn: One Last Chance | played | 640 | 58% (54–62) n=543 | 897 → 631 | 30% | 328 / 181 / 131 | 71% (65–76) n=260 | 49% (43–56) n=220 | 40% (31–50) n=99 |

(35 more card uses in the JSON report.)

Legal but never taken: Adam Smasher: Ender of Legends (Legend play, legal in 656 turns), Johnny Silverhand: Never Stop Fighting (reaction, legal in 5 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23859 | 10% | 0 / 1814 / 6554 / 10656 / 4772 / 63 |
| gig/steal | 4180 | 36% | 386 / 751 / 1895 / 1134 / 14 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3378 | 63% | 0 / 1897 / 1449 / 32 / 0 / 0 |
| unit/equip | 2482 | 79% | 319 / 580 / 1437 / 146 / 0 / 0 |
| gigValue/adjust | 2045 | 24% | 0 / 0 / 184 / 433 / 1100 / 328 |
| card/search | 1676 | 74% | 0 / 738 / 913 / 25 / 0 / 0 |
| mulligan | 968 | 14% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 606 | 43% | 80 / 136 / 361 / 29 / 0 / 0 |
| card/playFree | 599 | 92% | 360 / 179 / 59 / 1 / 0 / 0 |
| card/trash | 487 | 49% | 0 / 487 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 350 | 60% | 159 / 119 / 72 / 0 / 0 / 0 |
| unit/spend | 219 | 79% | 134 / 56 / 29 / 0 / 0 / 0 |
| card/discard | 73 | 58% | 23 / 18 / 31 / 1 / 0 / 0 |
| unit/protect | 58 | 52% | 16 / 29 / 13 / 0 / 0 / 0 |
| card/defeat | 27 | 96% | 24 / 2 / 1 / 0 / 0 / 0 |
| yesno/draw | 14 | 100% | 0 / 14 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 4 | 50% | 0 / 4 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 4 | 0% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 2791 attacks. Reacted to 975 (deck won 50% (46–54) n=644): stole 315, attackerGone 41, targetGone 533, bothGone 86. Let 1816 resolve (48% (44–52) n=698): stole 1414, stoleNothing 15, attackerGone 7, targetGone 314, bothGone 66. Choices: endReact 2120, block 596, call 414, ability 185, play 63.

## Showdown week Dec 3 #12: Smasher / V / Saburo (RRG) — 968 games, 54% won, 40996 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1471 | 56% (52–60) n=618 | 1720 → 1327 | 23% | 159 / 584 / 728 | 76% (71–80) n=303 | 56% (49–63) n=207 | 50% (45–55) n=411 |
| V: Streetkid | attacked | 1076 | 47% (43–50) n=642 | 1286 → 1076 | 16% | 153 / 403 / 520 | 62% (57–67) n=371 | 55% (45–65) n=91 | 33% (28–39) n=308 |
| Pepe Najarro: Working Doubles | played | 912 | 55% (52–59) n=664 | 1527 → 904 | 41% | 514 / 226 / 172 | 64% (59–69) n=332 | 52% (47–58) n=299 | 41% (34–49) n=155 |
| All is Lost | sold | 843 | 53% (49–57) n=627 | 1297 → 843 | 35% | 371 / 243 / 229 | 62% (56–67) n=296 | 53% (47–60) n=225 | 40% (34–47) n=219 |
| Yorinobu Arasaka: Steel Dragon | played | 830 | 60% (56–64) n=656 | 1064 → 830 | 22% | 0 / 295 / 535 | 81% (75–85) n=217 | 67% (57–76) n=97 | 50% (45–55) n=417 |
| Animals Wrecker | attacked | 818 | 70% (65–74) n=404 | 826 → 781 | 5% | 0 / 209 / 609 | 90% (85–94) n=178 | 78% (68–85) n=85 | 64% (58–69) n=280 |
| Adam Smasher: Ender of Legends | called | 771 | 55% (51–58) n=771 | 771 → 771 | 0% | 355 / 257 / 159 | 64% (59–68) n=521 | 35% (27–43) n=139 | 38% (29–47) n=111 |
| V: Streetkid | called | 765 | 53% (50–57) n=765 | 765 → 765 | 0% | 400 / 209 / 156 | 59% (54–63) n=477 | 43% (36–51) n=155 | 44% (36–53) n=133 |
| Saburo Arasaka: Stubborn Patriarch | called | 761 | 54% (50–58) n=761 | 761 → 761 | 0% | 334 / 278 / 149 | 62% (58–66) n=476 | 47% (39–55) n=152 | 34% (26–42) n=133 |
| Yorinobu Arasaka: Steel Dragon | attacked | 750 | 73% (69–77) n=453 | 736 → 708 | 4% | 0 / 0 / 750 | 94% (90–97) n=197 | 89% (81–93) n=96 | 64% (58–69) n=309 |
| V: Streetkid | Go Solo (self-paid 688) | 688 | 46% (42–50) n=688 | 1628 → 688 | 58% | 167 / 245 / 276 | 55% (49–60) n=337 | 45% (35–55) n=98 | 34% (29–40) n=253 |
| Industrial Assembly | sold | 669 | 54% (49–58) n=538 | 1710 → 669 | 61% | 163 / 290 / 216 | 63% (56–70) n=187 | 58% (50–65) n=161 | 48% (42–54) n=266 |
| Mantis Blades | sold | 669 | 53% (49–57) n=558 | 1058 → 669 | 37% | 409 / 91 / 169 | 65% (59–70) n=241 | 47% (41–54) n=222 | 43% (35–50) n=157 |
| Meredith Stout: Stone Cold Corpo | attacked | 609 | 57% (52–62) n=395 | 1174 → 596 | 49% | 39 / 180 / 390 | 82% (76–87) n=206 | 51% (41–61) n=92 | 41% (34–48) n=195 |
| Synapse Burnout | sold | 609 | 52% (48–57) n=518 | 1034 → 609 | 41% | 297 / 157 / 155 | 58% (52–64) n=237 | 50% (43–58) n=177 | 47% (39–54) n=159 |

(35 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1628 turns), Maelstrom Zealots (reaction, legal in 8 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23540 | 8% | 0 / 2062 / 6345 / 9075 / 5920 / 138 |
| gig/steal | 5394 | 31% | 334 / 700 / 2250 / 2091 / 19 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2030 | 65% | 0 / 1502 / 521 / 7 / 0 / 0 |
| unit/defeat | 1142 | 62% | 381 / 353 / 387 / 21 / 0 / 0 |
| card/search | 972 | 62% | 333 / 311 / 260 / 64 / 4 / 0 |
| mulligan | 968 | 18% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/playFree | 805 | 52% | 0 / 185 / 554 / 66 / 0 / 0 |
| unit/equip | 775 | 85% | 129 / 208 / 397 / 41 / 0 / 0 |
| gigValue/adjust | 404 | 8% | 0 / 17 / 151 / 24 / 100 / 112 |
| unit/spend | 385 | 66% | 161 / 130 / 93 / 1 / 0 / 0 |
| unit/ready | 261 | 97% | 0 / 227 / 34 / 0 / 0 / 0 |
| gigValue/setGig | 197 | 7% | 0 / 0 / 8 / 30 / 40 / 119 |
| unit/sacrifice | 100 | 81% | 70 / 18 / 12 / 0 / 0 / 0 |
| card/discard | 75 | 52% | 14 / 16 / 35 / 10 / 0 / 0 |
| unit/pump | 55 | 76% | 25 / 16 / 14 / 0 / 0 / 0 |
| yesno/draw | 12 | 100% | 0 / 12 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 5 | 0% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 4 | 50% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 1902 attacks. Reacted to 674 (deck won 50% (46–55) n=498): stole 308, attackerGone 39, targetGone 283, bothGone 44. Let 1228 resolve (52% (48–56) n=530): stole 904, stoleNothing 7, attackerGone 3, targetGone 268, bothGone 46. Choices: block 252, endReact 1315, call 409, play 54.

## Showdown week Dec 3 #13: V / Jackie / Padre (RGG) — 968 games, 65% won, 44438 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| MaxTac AV | attacked | 1427 | 70% (66–74) n=539 | 1444 → 1309 | 9% | 0 / 654 / 773 | 79% (74–83) n=382 | 73% (65–80) n=145 | 66% (60–71) n=294 |
| Jackie Welles: Mama's Favorite | attacked | 1095 | 60% (56–64) n=600 | 1223 → 1095 | 10% | 0 / 378 / 717 | 73% (69–78) n=372 | 66% (57–74) n=129 | 47% (41–53) n=278 |
| Pepe Najarro: Working Doubles | attacked | 990 | 69% (64–73) n=436 | 1104 → 961 | 13% | 124 / 371 / 495 | 81% (76–86) n=259 | 63% (55–70) n=169 | 63% (56–69) n=207 |
| Peace Offering | sold | 930 | 64% (60–68) n=682 | 1861 → 930 | 50% | 307 / 383 / 240 | 70% (65–74) n=377 | 59% (52–65) n=210 | 56% (49–62) n=228 |
| MaxTac Squadron | attacked | 902 | 64% (60–68) n=459 | 1087 → 818 | 25% | 105 / 327 / 470 | 75% (69–80) n=266 | 61% (54–68) n=178 | 58% (51–65) n=190 |
| Padre: Man of the Cross | ability | 901 | 56% (52–60) n=582 | 2719 → 901 | 67% | 11 / 122 / 768 | 72% (68–76) n=416 | 21% (15–29) n=127 | 21% (16–28) n=182 |
| Memory Relapse | sold | 892 | 66% (62–69) n=669 | 2468 → 892 | 64% | 108 / 362 / 422 | 74% (69–78) n=351 | 63% (56–70) n=163 | 56% (50–62) n=256 |
| V: Streetkid | attacked | 872 | 58% (54–62) n=515 | 1030 → 872 | 15% | 86 / 210 / 576 | 71% (66–76) n=311 | 56% (47–64) n=126 | 38% (32–45) n=208 |
| Sandevistan | sold | 854 | 64% (60–67) n=643 | 1134 → 854 | 25% | 478 / 215 / 161 | 70% (65–75) n=347 | 56% (49–62) n=245 | 59% (51–66) n=155 |
| MaxTac AV | played | 853 | 66% (62–69) n=639 | 1390 → 853 | 39% | 380 / 217 / 256 | 73% (68–77) n=380 | 63% (56–69) n=211 | 46% (38–53) n=162 |
| MaxTac Squadron | played | 824 | 65% (61–68) n=640 | 1911 → 776 | 59% | 319 / 284 / 221 | 71% (66–76) n=322 | 56% (50–62) n=255 | 62% (54–70) n=142 |
| Johnny Silverhand: Never Stop Fighting | attacked | 731 | 70% (64–75) n=300 | 514 → 478 | 7% | 0 / 136 / 595 | 87% (82–91) n=191 | 80% (70–88) n=76 | 48% (40–57) n=130 |
| Jackie Welles: Mama's Favorite | called | 726 | 66% (62–69) n=726 | 726 → 726 | 0% | 260 / 270 / 196 | 74% (70–78) n=466 | 47% (39–55) n=155 | 56% (47–65) n=105 |
| V: Streetkid | called | 711 | 64% (60–67) n=711 | 711 → 711 | 0% | 275 / 260 / 176 | 69% (65–73) n=457 | 49% (41–57) n=148 | 62% (53–71) n=106 |
| Padre: Man of the Cross | called | 649 | 66% (62–70) n=649 | 649 → 649 | 0% | 261 / 236 / 152 | 71% (66–75) n=414 | 61% (52–69) n=132 | 54% (45–64) n=103 |

(35 more card uses in the JSON report.)

Legal but never taken: Jackie Welles: Mama's Favorite (Legend play, legal in 1337 turns), V: Streetkid (Legend play, legal in 1759 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23840 | 7% | 0 / 2306 / 6197 / 9015 / 6173 / 149 |
| gig/steal | 4928 | 36% | 391 / 929 / 2370 / 1222 / 16 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2853 | 60% | 0 / 1804 / 1028 / 21 / 0 / 0 |
| gigValue/setGig | 1050 | 7% | 0 / 3 / 21 / 81 / 235 / 710 |
| mulligan | 968 | 17% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/ready | 960 | 60% | 345 / 456 / 159 / 0 / 0 / 0 |
| unit/equip | 890 | 79% | 234 / 266 / 354 / 36 / 0 / 0 |
| mode/mode | 872 | 60% | 0 / 872 / 0 / 0 / 0 / 0 |
| gig/swapGive | 847 | 33% | 0 / 34 / 599 / 212 / 2 / 0 |
| gig/swapTake | 695 | 52% | 146 / 208 / 224 / 114 / 3 / 0 |
| unit/spend | 655 | 73% | 345 / 219 / 91 / 0 / 0 / 0 |
| unit/defeat | 623 | 57% | 202 / 212 / 203 / 6 / 0 / 0 |
| yesno/replaceDefeat | 531 | 13% | 0 / 531 / 0 / 0 / 0 / 0 |
| card/search | 486 | 82% | 319 / 86 / 48 / 29 / 4 / 0 |
| card/discard | 125 | 58% | 35 / 38 / 52 / 0 / 0 / 0 |
| unit/sacrifice | 101 | 76% | 53 / 29 / 18 / 1 / 0 / 0 |
| gigValue/adjust | 85 | 8% | 0 / 0 / 0 / 1 / 38 / 46 |
| unit/pump | 34 | 56% | 4 / 17 / 13 / 0 / 0 / 0 |
| yesno/draw | 13 | 100% | 0 / 13 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 50% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2489 attacks. Reacted to 949 (deck won 58% (54–62) n=628): fizzled 7, stole 318, attackerGone 32, targetGone 544, bothGone 48. Let 1540 resolve (61% (57–65) n=635): stole 1082, stoleNothing 15, attackerGone 6, targetGone 345, bothGone 90, noneGone 2. Choices: endReact 1718, call 555, block 538, play 31, ability 11.

## Showdown week Dec 3 #14: Sasha / Jackie / Padre (BGG) — 968 games, 51% won, 41166 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| MaxTac AV | attacked | 1430 | 58% (54–62) n=532 | 1483 → 1314 | 11% | 0 / 584 / 846 | 71% (66–75) n=359 | 64% (56–71) n=144 | 46% (41–52) n=278 |
| Jackie Welles: Mama's Favorite | attacked | 1397 | 49% (45–53) n=727 | 1527 → 1397 | 9% | 0 / 554 / 843 | 68% (64–73) n=423 | 61% (52–69) n=123 | 36% (31–41) n=391 |
| Padre: Man of the Cross | ability | 1197 | 48% (44–52) n=700 | 3234 → 1197 | 63% | 34 / 224 / 939 | 67% (62–71) n=453 | 22% (16–29) n=149 | 18% (14–23) n=298 |
| Pepe Najarro: Working Doubles | attacked | 1186 | 55% (51–60) n=517 | 1361 → 1115 | 18% | 121 / 419 / 646 | 75% (69–79) n=276 | 66% (59–72) n=204 | 45% (40–51) n=280 |
| Psycho Squad | attacked | 1180 | 56% (52–60) n=516 | 1368 → 1109 | 19% | 125 / 447 / 608 | 77% (72–82) n=259 | 67% (60–73) n=213 | 45% (39–50) n=278 |
| Riot Shield | sold | 923 | 53% (49–57) n=671 | 1280 → 923 | 28% | 461 / 247 / 215 | 58% (53–64) n=304 | 56% (50–62) n=273 | 41% (34–47) n=212 |
| Psycho Squad | played | 886 | 50% (46–54) n=659 | 2110 → 868 | 59% | 393 / 188 / 305 | 53% (48–59) n=307 | 54% (48–59) n=271 | 35% (29–42) n=195 |
| Pepe Najarro: Working Doubles | played | 874 | 53% (49–56) n=669 | 2125 → 856 | 60% | 384 / 198 / 292 | 61% (55–66) n=295 | 54% (48–60) n=282 | 32% (25–39) n=187 |
| MaxTac AV | played | 872 | 53% (49–56) n=656 | 1409 → 872 | 38% | 369 / 257 / 246 | 63% (57–67) n=350 | 49% (43–56) n=211 | 36% (29–43) n=190 |
| Sandevistan | sold | 862 | 52% (48–56) n=650 | 1264 → 862 | 32% | 438 / 203 / 221 | 53% (48–59) n=333 | 58% (52–64) n=251 | 42% (35–49) n=185 |
| NetWatch Netdriver | sold | 855 | 53% (49–57) n=637 | 1878 → 855 | 54% | 280 / 268 / 307 | 63% (57–68) n=320 | 53% (46–61) n=172 | 36% (31–42) n=254 |
| Jackie Welles: Mama's Favorite | called | 802 | 52% (49–56) n=802 | 802 → 802 | 0% | 352 / 330 / 120 | 58% (54–62) n=522 | 45% (37–53) n=147 | 38% (31–47) n=133 |
| Sasha Yakovleva: Won't Let You Down | called | 763 | 52% (49–56) n=763 | 763 → 763 | 0% | 325 / 310 / 128 | 56% (51–60) n=500 | 47% (39–56) n=131 | 45% (36–53) n=132 |
| Jackie Welles: Mama's Favorite | Go Solo (self-paid 749) | 749 | 49% (45–52) n=749 | 1375 → 749 | 46% | 0 / 449 / 300 | 60% (54–65) n=282 | 62% (52–72) n=85 | 37% (32–42) n=382 |
| Padre: Man of the Cross | called | 734 | 54% (51–58) n=734 | 734 → 734 | 0% | 320 / 306 / 108 | 58% (53–62) n=471 | 58% (49–67) n=122 | 38% (31–47) n=141 |

(41 more card uses in the JSON report.)

Legal but never taken: Jackie Welles: Mama's Favorite (Legend play, legal in 1377 turns), Sasha Yakovleva: Won't Let You Down (Legend play, legal in 2897 turns), Reboot Optics (played, legal in 550 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23123 | 7% | 0 / 2590 / 5987 / 8278 / 6110 / 158 |
| gig/steal | 4860 | 33% | 269 / 728 / 2277 / 1568 / 18 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/setGig | 1243 | 9% | 13 / 8 / 31 / 106 / 326 / 759 |
| react | 1056 | 44% | 0 / 656 / 400 / 0 / 0 / 0 |
| mulligan | 968 | 42% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 933 | 62% | 0 / 933 / 0 / 0 / 0 / 0 |
| gig/swapGive | 868 | 35% | 0 / 44 / 619 / 204 / 1 / 0 |
| unit/spend | 773 | 79% | 481 / 208 / 84 / 0 / 0 / 0 |
| gig/swapTake | 710 | 53% | 152 / 169 / 282 / 101 / 6 / 0 |
| unit/defeat | 677 | 64% | 280 / 210 / 185 / 2 / 0 / 0 |
| unit/equip | 505 | 88% | 163 / 109 / 211 / 22 / 0 / 0 |
| card/discard | 494 | 64% | 62 / 205 / 225 / 2 / 0 / 0 |
| yesno/replaceDefeat | 343 | 29% | 0 / 343 / 0 / 0 / 0 / 0 |
| unit/ready | 302 | 88% | 0 / 249 / 53 / 0 / 0 / 0 |
| unit/bottomdeck | 142 | 47% | 29 / 49 / 63 / 1 / 0 / 0 |
| unit/sacrifice | 126 | 90% | 97 / 23 / 6 / 0 / 0 / 0 |
| gigValue/adjust | 108 | 23% | 0 / 23 / 52 / 4 / 18 / 11 |
| unit/pump | 27 | 67% | 6 / 13 / 8 / 0 / 0 / 0 |
| yesno/draw | 17 | 100% | 0 / 17 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 11 | 55% | 0 / 11 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 6 | 0% | 0 / 6 / 0 / 0 / 0 / 0 |
| card/discardForNothing | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 1008 attacks. Reacted to 566 (deck won 46% (41–50) n=480): fizzled 59, stole 383, stoleNothing 2, attackerGone 22, targetGone 71, bothGone 17, noneGone 12. Let 442 resolve (45% (39–51) n=267): stole 336, targetGone 93, bothGone 11, noneGone 2. Choices: call 478, endReact 465, ability 65, play 45, block 3.

## Showdown week Dec 3 #15: Alt / Jackie / Hanako (BBG) — 968 games, 54% won, 48841 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1518 | 56% (52–60) n=639 | 1576 → 1360 | 14% | 139 / 600 / 779 | 77% (72–81) n=358 | 60% (53–66) n=229 | 41% (36–46) n=342 |
| Jacked-In Voodoo Boy | played | 1203 | 55% (51–58) n=772 | 1815 → 1129 | 38% | 442 / 393 / 368 | 67% (63–71) n=491 | 44% (38–50) n=234 | 24% (19–30) n=212 |
| Pepe Najarro: Working Doubles | played | 1194 | 53% (49–56) n=769 | 1847 → 1165 | 37% | 411 / 395 / 388 | 66% (62–71) n=442 | 46% (40–51) n=287 | 26% (21–31) n=250 |
| Alt Cunningham: Soulkiller Architect | ability | 1127 | 50% (47–54) n=707 | 3008 → 1093 | 64% | 5 / 292 / 830 | 73% (68–77) n=415 | 45% (36–54) n=115 | 19% (15–23) n=342 |
| Jacked-In Voodoo Boy | attacked | 1075 | 57% (53–61) n=556 | 1063 → 932 | 12% | 111 / 378 / 586 | 72% (67–76) n=362 | 63% (54–70) n=136 | 36% (30–42) n=234 |
| Psycho Squad | attacked | 983 | 55% (51–59) n=480 | 1118 → 932 | 17% | 80 / 377 / 526 | 77% (71–82) n=238 | 58% (50–66) n=153 | 39% (33–45) n=249 |
| Floor It | sold | 907 | 55% (51–59) n=664 | 1543 → 907 | 41% | 402 / 201 / 304 | 69% (64–74) n=331 | 51% (44–57) n=251 | 33% (27–40) n=201 |
| Peace Offering | sold | 836 | 54% (50–58) n=631 | 1415 → 836 | 41% | 403 / 200 / 233 | 67% (62–72) n=325 | 49% (43–55) n=245 | 37% (30–44) n=158 |
| Hanako Arasaka: Daughter of the Emperor | ability | 809 | 44% (40–48) n=566 | 2995 → 809 | 73% | 10 / 248 / 551 | 65% (59–70) n=318 | 29% (20–39) n=84 | 15% (12–20) n=271 |
| Psycho Squad | played | 807 | 51% (48–55) n=635 | 1258 → 802 | 36% | 295 / 266 / 246 | 66% (61–71) n=338 | 43% (37–50) n=210 | 28% (22–35) n=177 |
| Trust No One | sold | 790 | 53% (49–57) n=604 | 1383 → 790 | 43% | 330 / 190 / 270 | 67% (61–72) n=285 | 51% (44–57) n=228 | 32% (26–39) n=189 |
| Chrome Reverie | sold | 776 | 55% (51–59) n=602 | 1489 → 776 | 48% | 364 / 210 / 202 | 65% (60–70) n=358 | 51% (44–58) n=174 | 29% (23–37) n=146 |
| Mox Inciters | played | 747 | 53% (49–57) n=611 | 1707 → 716 | 58% | 113 / 328 / 306 | 69% (64–74) n=314 | 45% (38–53) n=157 | 31% (25–38) n=204 |
| Jackie Welles: Pour One Out For Me | called | 731 | 56% (52–59) n=731 | 731 → 731 | 0% | 272 / 369 / 90 | 63% (59–67) n=514 | 49% (40–58) n=117 | 24% (17–33) n=100 |
| Nocturne OP55 N1 | sold | 719 | 52% (48–56) n=565 | 1827 → 719 | 61% | 221 / 270 / 228 | 64% (58–69) n=305 | 47% (39–55) n=147 | 33% (27–40) n=195 |

(28 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23972 | 7% | 0 / 1883 / 5951 / 10165 / 5824 / 149 |
| gig/steal | 4123 | 36% | 301 / 826 / 1932 / 1039 / 25 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2518 | 56% | 0 / 1637 / 866 / 15 / 0 / 0 |
| gigValue/adjust | 2389 | 23% | 0 / 63 / 707 / 903 / 624 / 92 |
| unit/bottomdeck | 1756 | 79% | 1173 / 308 / 272 / 3 / 0 / 0 |
| card/search | 1640 | 56% | 0 / 388 / 1252 / 0 / 0 / 0 |
| card/discard | 1308 | 55% | 204 / 536 / 535 / 33 / 0 / 0 |
| mulligan | 968 | 14% | 0 / 968 / 0 / 0 / 0 / 0 |
| gig/swapGive | 809 | 35% | 29 / 69 / 410 / 299 / 2 / 0 |
| gig/swapTake | 809 | 33% | 45 / 120 / 363 / 274 / 7 / 0 |
| card/playFromTrash | 738 | 66% | 334 / 209 / 177 / 17 / 1 / 0 |
| unit/ready | 708 | 100% | 0 / 462 / 246 / 0 / 0 / 0 |
| unit/mustAttack | 607 | 61% | 233 / 233 / 141 / 0 / 0 / 0 |
| unit/weaken | 504 | 61% | 152 / 174 / 176 / 2 / 0 / 0 |
| card/freePlay | 499 | 60% | 0 / 132 / 289 / 75 / 3 / 0 |
| yesno/discardFor | 427 | 100% | 0 / 427 / 0 / 0 / 0 / 0 |
| mode/mode | 329 | 94% | 0 / 22 / 307 / 0 / 0 / 0 |
| unit/cantAttack | 325 | 56% | 99 / 107 / 116 / 3 / 0 / 0 |
| gigValue/setGig | 308 | 13% | 0 / 5 / 22 / 31 / 57 / 193 |
| unit/sacrifice | 109 | 94% | 79 / 23 / 7 / 0 / 0 / 0 |
| unit/call | 93 | 100% | 0 / 40 / 53 / 0 / 0 / 0 |
| card/discardForNothing | 16 | 0% | 0 / 7 / 8 / 1 / 0 / 0 |
| yesno/draw | 7 | 100% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 60% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2273 attacks. Reacted to 994 (deck won 47% (43–51) n=655): stole 419, stoleNothing 3, attackerGone 18, targetGone 516, bothGone 38. Let 1279 resolve (47% (43–51) n=564): stole 850, stoleNothing 3, attackerGone 5, targetGone 358, bothGone 63. Choices: endReact 1404, block 460, call 537, play 117.

## Showdown week Dec 3 #16: Smasher / River / Viktor (RYY) — 968 games, 53% won, 44265 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Johnny Silverhand: Never Stop Fighting | attacked | 1188 | 63% (58–67) n=459 | 859 → 791 | 8% | 0 / 191 / 997 | 81% (75–85) n=272 | 77% (67–84) n=94 | 47% (41–54) n=257 |
| MaxTac Suppression Team | attacked | 1124 | 57% (53–62) n=519 | 1185 → 1043 | 12% | 0 / 426 / 698 | 75% (70–80) n=302 | 65% (56–72) n=127 | 45% (40–51) n=276 |
| Mandibular Upgrade | sold | 1104 | 53% (50–57) n=733 | 1220 → 1104 | 10% | 554 / 250 / 300 | 59% (54–64) n=392 | 51% (45–56) n=281 | 40% (34–46) n=233 |
| 6th Street Recruits | attacked | 1032 | 58% (54–63) n=438 | 1151 → 991 | 14% | 130 / 441 / 461 | 70% (64–76) n=238 | 53% (45–60) n=166 | 54% (48–60) n=235 |
| MaxTac Suppression Team | played | 873 | 54% (51–58) n=671 | 1617 → 871 | 46% | 219 / 384 / 270 | 67% (62–72) n=338 | 49% (42–56) n=187 | 40% (34–46) n=234 |
| Johnny Silverhand: Never Stop Fighting | played | 844 | 55% (51–58) n=661 | 1618 → 844 | 48% | 0 / 457 / 387 | 70% (64–75) n=311 | 48% (39–56) n=122 | 41% (35–46) n=317 |
| Zetatech Faceplate | sold | 841 | 55% (51–59) n=627 | 2568 → 841 | 67% | 114 / 365 / 362 | 62% (57–68) n=284 | 54% (46–61) n=153 | 47% (42–53) n=291 |
| Adam Smasher: Ender of Legends | called | 801 | 55% (52–58) n=801 | 801 → 801 | 0% | 348 / 242 / 211 | 63% (58–67) n=532 | 47% (39–55) n=153 | 31% (23–40) n=116 |
| River Ward: Detective on the Hunt | called | 787 | 54% (50–57) n=787 | 796 → 787 | 1% | 363 / 265 / 159 | 62% (58–66) n=513 | 40% (33–48) n=149 | 34% (26–42) n=125 |
| River Ward: Detective on the Hunt | ability | 776 | 52% (48–56) n=521 | 3068 → 776 | 75% | 85 / 250 / 441 | 67% (62–72) n=317 | 36% (27–47) n=91 | 30% (24–36) n=211 |
| Adam Smasher: Ender of Legends | attacked | 772 | 51% (47–55) n=596 | 833 → 772 | 7% | 0 / 0 / 772 | 83% (78–87) n=276 | 72% (62–79) n=106 | 19% (15–24) n=298 |
| Viktor Vektor: Sit Down and Relax | called | 762 | 54% (50–57) n=762 | 764 → 762 | 0% | 343 / 295 / 124 | 61% (57–65) n=515 | 43% (35–51) n=137 | 34% (25–43) n=110 |
| Mantis Blades | sold | 757 | 50% (46–54) n=593 | 1444 → 757 | 48% | 393 / 173 / 191 | 60% (55–66) n=305 | 45% (38–52) n=208 | 31% (25–39) n=160 |
| 6th Street Recruits | played | 663 | 56% (52–60) n=551 | 964 → 660 | 32% | 370 / 158 / 135 | 67% (61–72) n=287 | 51% (44–57) n=229 | 41% (32–51) n=97 |
| Dexter DeShawn: One Last Chance | attacked | 637 | 53% (48–59) n=343 | 855 → 624 | 27% | 72 / 259 / 306 | 69% (61–75) n=181 | 55% (45–64) n=99 | 46% (39–53) n=178 |

(37 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23918 | 9% | 0 / 1912 / 6797 / 10106 / 5024 / 79 |
| gig/steal | 4605 | 36% | 424 / 812 / 2046 / 1311 / 12 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2708 | 66% | 0 / 1678 / 1016 / 14 / 0 / 0 |
| unit/equip | 2328 | 80% | 268 / 507 / 1378 / 175 / 0 / 0 |
| gigValue/adjust | 1966 | 19% | 0 / 0 / 139 / 351 / 1013 / 463 |
| card/search | 1504 | 72% | 0 / 603 / 895 / 6 / 0 / 0 |
| mulligan | 968 | 25% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 619 | 42% | 66 / 160 / 366 / 27 / 0 / 0 |
| card/playFree | 618 | 89% | 366 / 176 / 74 / 2 / 0 / 0 |
| card/trash | 461 | 53% | 0 / 461 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 339 | 53% | 127 / 128 / 83 / 1 / 0 / 0 |
| unit/spend | 201 | 77% | 114 / 58 / 28 / 1 / 0 / 0 |
| card/discard | 83 | 42% | 19 / 22 / 39 / 3 / 0 / 0 |
| card/defeat | 34 | 88% | 25 / 8 / 1 / 0 / 0 / 0 |
| yesno/draw | 17 | 100% | 0 / 17 / 0 / 0 / 0 / 0 |
| unit/call | 12 | 100% | 0 / 2 / 10 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 40% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 5 | 40% | 0 / 5 / 0 / 0 / 0 / 0 |
| yesno/call | 2 | 100% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2426 attacks. Reacted to 790 (deck won 46% (42–50) n=570): stole 352, stoleNothing 1, attackerGone 20, targetGone 396, bothGone 20, noneGone 1. Let 1636 resolve (50% (46–53) n=647): stole 1269, stoleNothing 15, attackerGone 5, targetGone 272, bothGone 75. Choices: call 381, endReact 1786, ability 175, block 353, play 13.

## Showdown week Dec 3 #17: Alt / Jackie / Hanako (BBG) — 968 games, 51% won, 48795 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1429 | 55% (51–58) n=621 | 1448 → 1294 | 11% | 151 / 643 / 635 | 69% (65–74) n=367 | 54% (47–60) n=208 | 45% (39–50) n=305 |
| Jacked-In Voodoo Boy | attacked | 1257 | 54% (50–58) n=576 | 1212 → 1043 | 14% | 148 / 448 / 661 | 68% (63–73) n=381 | 52% (44–60) n=158 | 32% (27–39) n=228 |
| Jacked-In Voodoo Boy | played | 1249 | 51% (48–55) n=799 | 1728 → 1167 | 32% | 545 / 326 / 378 | 63% (58–67) n=510 | 40% (34–46) n=254 | 23% (17–30) n=178 |
| Alt Cunningham: Soulkiller Architect | ability | 1184 | 48% (44–52) n=725 | 3102 → 1162 | 63% | 10 / 304 / 870 | 66% (61–70) n=452 | 36% (28–45) n=127 | 18% (14–22) n=337 |
| Pepe Najarro: Working Doubles | played | 1156 | 52% (49–56) n=755 | 1689 → 1140 | 33% | 439 / 365 / 352 | 65% (60–69) n=447 | 47% (41–52) n=283 | 26% (20–32) n=191 |
| Hanako Arasaka: Daughter of the Emperor | ability | 856 | 40% (36–44) n=542 | 2942 → 856 | 71% | 31 / 237 / 588 | 56% (51–62) n=313 | 30% (22–40) n=100 | 15% (11–20) n=266 |
| Peace Offering | sold | 837 | 52% (48–56) n=633 | 1382 → 837 | 39% | 419 / 175 / 243 | 63% (58–68) n=336 | 46% (40–53) n=239 | 31% (24–39) n=144 |
| Valentino Street Racer | played | 767 | 51% (47–55) n=615 | 1220 → 736 | 40% | 240 / 275 / 252 | 59% (54–64) n=341 | 45% (38–52) n=201 | 35% (28–43) n=137 |
| Alt Cunningham: Soulkiller Architect | called | 756 | 53% (50–57) n=756 | 756 → 756 | 0% | 285 / 364 / 107 | 63% (59–68) n=512 | 35% (28–43) n=157 | 25% (17–35) n=87 |
| Trust No One | sold | 747 | 52% (48–56) n=578 | 1277 → 747 | 42% | 324 / 182 / 241 | 63% (57–68) n=287 | 49% (43–56) n=224 | 31% (24–39) n=145 |
| Jackie Welles: Pour One Out For Me | called | 735 | 52% (48–56) n=735 | 735 → 735 | 0% | 288 / 353 / 94 | 59% (54–63) n=481 | 42% (35–50) n=169 | 35% (26–46) n=85 |
| Valentino Street Racer | attacked | 727 | 53% (48–57) n=436 | 951 → 689 | 28% | 47 / 277 / 403 | 70% (64–76) n=253 | 58% (48–66) n=113 | 30% (24–37) n=181 |
| Nocturne OP55 N1 | sold | 711 | 51% (47–55) n=563 | 1760 → 711 | 60% | 237 / 262 / 212 | 60% (55–66) n=304 | 51% (43–59) n=149 | 28% (22–35) n=173 |
| Hanako Arasaka: Daughter of the Emperor | called | 710 | 52% (48–56) n=710 | 710 → 710 | 0% | 268 / 345 / 97 | 60% (56–64) n=479 | 38% (30–45) n=160 | 31% (21–42) n=71 |
| Maman Brigitte: Spirit of Death | played | 665 | 55% (50–59) n=564 | 1128 → 665 | 41% | 214 / 206 / 245 | 67% (61–72) n=285 | 49% (41–56) n=181 | 36% (29–44) n=157 |

(35 more card uses in the JSON report.)

Legal but never taken: Take Control (played, legal in 678 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23851 | 7% | 0 / 1868 / 5939 / 10262 / 5634 / 148 |
| gig/steal | 4072 | 37% | 382 / 843 / 1865 / 960 / 22 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2111 | 54% | 0 / 1382 / 720 / 9 / 0 / 0 |
| gigValue/adjust | 2050 | 25% | 0 / 55 / 522 / 829 / 547 / 97 |
| unit/bottomdeck | 1855 | 80% | 1228 / 338 / 284 / 5 / 0 / 0 |
| card/search | 1795 | 58% | 0 / 417 / 1378 / 0 / 0 / 0 |
| card/discard | 1406 | 50% | 194 / 523 / 636 / 52 / 1 / 0 |
| mulligan | 968 | 23% | 0 / 968 / 0 / 0 / 0 / 0 |
| gig/swapGive | 856 | 36% | 39 / 75 / 429 / 312 / 1 / 0 |
| gig/swapTake | 856 | 33% | 48 / 126 / 382 / 286 / 14 / 0 |
| card/playFromTrash | 806 | 61% | 315 / 232 / 236 / 23 / 0 / 0 |
| unit/ready | 635 | 100% | 0 / 413 / 222 / 0 / 0 / 0 |
| unit/adrenaline | 559 | 61% | 268 / 185 / 106 / 0 / 0 / 0 |
| card/freePlay | 501 | 63% | 0 / 151 / 289 / 61 / 0 / 0 |
| yesno/discardFor | 472 | 100% | 0 / 472 / 0 / 0 / 0 / 0 |
| unit/weaken | 380 | 68% | 144 / 132 / 104 / 0 / 0 / 0 |
| unit/mustAttack | 327 | 63% | 143 / 104 / 78 / 2 / 0 / 0 |
| mode/mode | 323 | 92% | 0 / 25 / 298 / 0 / 0 / 0 |
| gigValue/setGig | 300 | 9% | 0 / 3 / 14 / 31 / 61 / 191 |
| unit/spend | 224 | 58% | 73 / 78 / 72 / 1 / 0 / 0 |
| unit/cantAttack | 198 | 55% | 58 / 77 / 63 / 0 / 0 / 0 |
| unit/stealMod | 107 | 69% | 18 / 48 / 40 / 1 / 0 / 0 |
| card/playFree | 90 | 81% | 0 / 57 / 33 / 0 / 0 / 0 |
| unit/sacrifice | 90 | 89% | 66 / 14 / 10 / 0 / 0 / 0 |
| unit/call | 55 | 100% | 0 / 27 / 28 / 0 / 0 / 0 |
| card/discardForNothing | 20 | 0% | 0 / 7 / 10 / 3 / 0 / 0 |
| yesno/draw | 11 | 100% | 0 / 11 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 40% | 0 / 5 / 0 / 0 / 0 / 0 |

Reaction windows: 1920 attacks. Reacted to 861 (deck won 44% (40–47) n=622): stole 344, stoleNothing 79, attackerGone 7, targetGone 406, bothGone 25. Let 1059 resolve (42% (38–46) n=480): stole 691, stoleNothing 10, attackerGone 1, targetGone 316, bothGone 41. Choices: endReact 1145, call 492, play 155, block 319.

## Showdown week Dec 3 #18: Smasher / River / Viktor (RYY) — 968 games, 57% won, 43848 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Johnny Silverhand: Never Stop Fighting | attacked | 1306 | 70% (66–74) n=493 | 954 → 876 | 8% | 0 / 272 / 1034 | 88% (83–91) n=290 | 79% (70–85) n=113 | 56% (50–62) n=251 |
| Mandibular Upgrade | sold | 1109 | 57% (54–61) n=753 | 1219 → 1109 | 9% | 574 / 234 / 301 | 70% (65–74) n=372 | 50% (45–56) n=300 | 40% (33–46) n=219 |
| Meredith Stout: Stone Cold Corpo | played | 978 | 59% (55–62) n=719 | 1974 → 956 | 52% | 269 / 357 / 352 | 72% (67–76) n=360 | 48% (42–54) n=260 | 51% (44–57) n=226 |
| Zetatech Faceplate | sold | 902 | 57% (54–61) n=661 | 2560 → 902 | 65% | 157 / 395 / 350 | 72% (66–76) n=306 | 48% (41–56) n=176 | 47% (41–52) n=277 |
| Johnny Silverhand: Never Stop Fighting | played | 837 | 60% (57–64) n=655 | 1545 → 837 | 46% | 0 / 499 / 338 | 75% (70–80) n=340 | 49% (41–58) n=134 | 44% (38–50) n=268 |
| Secondhand Bombus | played | 831 | 53% (49–57) n=609 | 2569 → 802 | 69% | 109 / 393 / 329 | 64% (59–69) n=379 | 41% (33–49) n=154 | 33% (26–41) n=166 |
| Adam Smasher: Ender of Legends | called | 801 | 57% (54–60) n=801 | 801 → 801 | 0% | 361 / 260 / 180 | 69% (65–73) n=508 | 36% (29–43) n=181 | 36% (27–45) n=112 |
| Dexter DeShawn: One Last Chance | attacked | 798 | 62% (57–66) n=393 | 965 → 768 | 20% | 102 / 330 / 366 | 78% (72–83) n=206 | 63% (55–71) n=138 | 52% (45–59) n=190 |
| River Ward: Detective on the Hunt | called | 779 | 58% (54–61) n=779 | 786 → 779 | 1% | 374 / 265 / 140 | 69% (64–72) n=503 | 39% (32–46) n=167 | 37% (28–46) n=109 |
| Viktor Vektor: Sit Down and Relax | called | 779 | 57% (54–61) n=779 | 780 → 779 | 0% | 380 / 269 / 130 | 65% (61–69) n=491 | 44% (37–51) n=169 | 44% (35–53) n=119 |
| Meredith Stout: Stone Cold Corpo | attacked | 747 | 62% (57–66) n=418 | 1064 → 720 | 32% | 62 / 283 / 402 | 77% (71–82) n=252 | 54% (46–62) n=142 | 45% (37–53) n=143 |
| Mantis Blades | sold | 738 | 55% (51–59) n=579 | 1317 → 738 | 44% | 374 / 182 / 182 | 62% (57–68) n=293 | 50% (43–56) n=213 | 40% (32–48) n=146 |
| Adam Smasher: Ender of Legends | attacked | 717 | 54% (50–58) n=571 | 778 → 717 | 8% | 0 / 0 / 717 | 84% (79–88) n=260 | 71% (61–79) n=86 | 24% (20–30) n=282 |
| River Ward: Detective on the Hunt | ability | 713 | 57% (52–61) n=509 | 3081 → 713 | 77% | 59 / 237 / 417 | 78% (73–82) n=302 | 32% (23–42) n=88 | 32% (26–39) n=190 |
| Dexter DeShawn: One Last Chance | played | 660 | 58% (53–62) n=550 | 919 → 646 | 30% | 318 / 193 / 149 | 69% (63–74) n=269 | 49% (42–56) n=209 | 44% (35–53) n=118 |

(36 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23419 | 9% | 0 / 1837 / 6478 / 10390 / 4658 / 56 |
| gig/steal | 4200 | 38% | 350 / 744 / 1921 / 1176 / 9 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3181 | 63% | 0 / 1881 / 1282 / 18 / 0 / 0 |
| unit/equip | 2151 | 80% | 274 / 406 / 1323 / 148 / 0 / 0 |
| gigValue/adjust | 1939 | 26% | 0 / 0 / 179 / 387 / 1067 / 306 |
| card/search | 1543 | 71% | 0 / 597 / 929 / 17 / 0 / 0 |
| mulligan | 968 | 17% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 728 | 55% | 188 / 185 / 340 / 15 / 0 / 0 |
| card/playFree | 562 | 90% | 325 / 177 / 59 / 1 / 0 / 0 |
| card/trash | 445 | 59% | 0 / 445 / 0 / 0 / 0 / 0 |
| unit/spend | 408 | 79% | 253 / 110 / 45 / 0 / 0 / 0 |
| unit/sacrifice | 297 | 56% | 125 / 113 / 58 / 1 / 0 / 0 |
| card/discard | 61 | 44% | 10 / 11 / 33 / 7 / 0 / 0 |
| unit/protect | 31 | 55% | 10 / 14 / 7 / 0 / 0 / 0 |
| unit/call | 19 | 100% | 0 / 7 / 12 / 0 / 0 / 0 |
| yesno/call | 7 | 100% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 6 | 67% | 0 / 6 / 0 / 0 / 0 / 0 |
| yesno/draw | 6 | 100% | 0 / 6 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 5 | 0% | 0 / 5 / 0 / 0 / 0 / 0 |

Reaction windows: 2684 attacks. Reacted to 950 (deck won 52% (48–56) n=621): stole 272, stoleNothing 2, attackerGone 47, targetGone 557, bothGone 72. Let 1734 resolve (54% (50–57) n=700): stole 1285, stoleNothing 20, attackerGone 19, targetGone 335, bothGone 75. Choices: endReact 2016, block 602, call 361, ability 171, play 31.

## Showdown week Dec 3 #19: Alt / Jackie / Hanako (BBG) — 968 games, 52% won, 49698 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Alt Cunningham: Soulkiller Architect | ability | 1559 | 49% (45–52) n=831 | 3099 → 1524 | 51% | 10 / 348 / 1201 | 65% (61–69) n=571 | 35% (29–43) n=176 | 12% (9–15) n=384 |
| Pepe Najarro: Working Doubles | attacked | 1532 | 56% (53–60) n=670 | 1603 → 1370 | 15% | 176 / 605 / 751 | 73% (68–77) n=412 | 59% (53–65) n=249 | 42% (36–47) n=279 |
| Jacked-In Voodoo Boy | attacked | 1340 | 53% (49–57) n=617 | 1330 → 1121 | 16% | 112 / 432 / 796 | 68% (63–72) n=436 | 53% (45–61) n=164 | 27% (22–33) n=245 |
| Jacked-In Voodoo Boy | played | 1296 | 52% (49–56) n=810 | 1791 → 1204 | 33% | 533 / 367 / 396 | 63% (59–67) n=550 | 41% (35–47) n=255 | 21% (15–28) n=146 |
| Pepe Najarro: Working Doubles | played | 1259 | 53% (50–57) n=800 | 1757 → 1239 | 29% | 425 / 407 / 427 | 63% (59–67) n=481 | 52% (47–58) n=335 | 23% (18–30) n=189 |
| Maman Brigitte: Spirit of Death | played | 1175 | 54% (51–58) n=771 | 1680 → 1173 | 30% | 375 / 329 / 471 | 64% (59–68) n=460 | 53% (47–59) n=266 | 32% (26–38) n=230 |
| Maman Brigitte: Spirit of Death | attacked | 1138 | 59% (55–63) n=579 | 1323 → 1040 | 21% | 0 / 474 / 664 | 75% (71–79) n=371 | 70% (62–76) n=164 | 33% (27–39) n=212 |
| Hanako Arasaka: Daughter of the Emperor | ability | 1047 | 41% (37–45) n=623 | 2970 → 1047 | 65% | 15 / 244 / 788 | 57% (52–61) n=390 | 29% (22–37) n=140 | 11% (8–15) n=284 |
| Valentino Street Racer | played | 867 | 52% (48–56) n=676 | 1411 → 829 | 41% | 218 / 338 / 311 | 63% (58–68) n=407 | 42% (36–49) n=215 | 27% (20–35) n=132 |
| Floor It | sold | 809 | 51% (47–55) n=626 | 1511 → 809 | 46% | 371 / 197 / 241 | 60% (54–65) n=331 | 52% (45–58) n=227 | 29% (22–37) n=142 |
| Alt Cunningham: Soulkiller Architect | called | 768 | 54% (51–58) n=768 | 768 → 768 | 0% | 245 / 392 / 131 | 63% (59–67) n=543 | 39% (32–47) n=151 | 20% (13–31) n=74 |
| Peace Offering | sold | 760 | 49% (45–53) n=597 | 1478 → 760 | 49% | 366 / 170 / 224 | 60% (54–65) n=301 | 44% (38–51) n=227 | 32% (25–40) n=142 |
| Riot Shield | sold | 745 | 52% (48–56) n=600 | 842 → 745 | 12% | 362 / 140 / 243 | 62% (56–67) n=311 | 51% (44–57) n=224 | 28% (21–37) n=123 |
| Hanako Arasaka: Daughter of the Emperor | called | 739 | 53% (50–57) n=739 | 739 → 739 | 0% | 226 / 391 / 122 | 61% (56–65) n=508 | 44% (37–52) n=154 | 23% (15–34) n=77 |
| Valentino Street Racer | attacked | 730 | 52% (48–57) n=447 | 962 → 690 | 28% | 43 / 268 / 419 | 67% (61–72) n=266 | 56% (48–64) n=130 | 35% (28–43) n=161 |

(29 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24852 | 8% | 0 / 1833 / 6304 / 10841 / 5736 / 138 |
| gig/steal | 4122 | 40% | 381 / 894 / 1951 / 888 / 8 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| unit/bottomdeck | 1938 | 85% | 1502 / 290 / 145 / 1 / 0 / 0 |
| card/search | 1824 | 55% | 0 / 404 / 1420 / 0 / 0 / 0 |
| card/discard | 1700 | 44% | 263 / 566 / 826 / 45 / 0 / 0 |
| react | 1654 | 48% | 0 / 951 / 699 / 4 / 0 / 0 |
| gigValue/adjust | 1541 | 22% | 0 / 58 / 345 / 510 / 497 / 131 |
| card/playFromTrash | 1208 | 49% | 341 / 338 / 453 / 76 / 0 / 0 |
| gig/swapGive | 1047 | 36% | 26 / 66 / 501 / 453 / 1 / 0 |
| gig/swapTake | 1047 | 31% | 57 / 114 / 511 / 355 / 10 / 0 |
| mulligan | 968 | 24% | 0 / 968 / 0 / 0 / 0 / 0 |
| yesno/discardFor | 834 | 99% | 0 / 834 / 0 / 0 / 0 / 0 |
| unit/adrenaline | 628 | 62% | 288 / 214 / 125 / 1 / 0 / 0 |
| unit/ready | 564 | 100% | 0 / 371 / 193 / 0 / 0 / 0 |
| mode/mode | 473 | 93% | 0 / 33 / 440 / 0 / 0 / 0 |
| unit/weaken | 472 | 72% | 163 / 148 / 159 / 2 / 0 / 0 |
| gigValue/setGig | 413 | 12% | 0 / 4 / 26 / 33 / 64 / 286 |
| unit/stealMod | 209 | 70% | 50 / 87 / 72 / 0 / 0 / 0 |
| unit/cantAttack | 134 | 65% | 48 / 46 / 40 / 0 / 0 / 0 |
| unit/sacrifice | 100 | 95% | 83 / 16 / 1 / 0 / 0 / 0 |
| unit/equip | 46 | 72% | 0 / 2 / 34 / 10 / 0 / 0 |
| unit/call | 33 | 100% | 0 / 13 / 20 / 0 / 0 / 0 |
| yesno/draw | 12 | 100% | 0 / 12 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 100% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 1527 attacks. Reacted to 781 (deck won 41% (37–45) n=589): stole 459, stoleNothing 161, attackerGone 6, targetGone 142, bothGone 13. Let 746 resolve (41% (36–46) n=350): stole 552, stoleNothing 2, attackerGone 1, targetGone 184, bothGone 7. Choices: play 326, endReact 794, call 527, block 7.

## Showdown week Dec 3 #2: V / Alt / Wakako (RBB) — 968 games, 54% won, 45913 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Jacked-In Voodoo Boy | attacked | 1221 | 55% (51–59) n=572 | 1203 → 1020 | 15% | 161 / 421 / 639 | 67% (63–72) n=418 | 48% (40–56) n=159 | 26% (20–32) n=180 |
| Jacked-In Voodoo Boy | played | 1177 | 53% (50–57) n=784 | 1633 → 1081 | 34% | 632 / 276 / 269 | 65% (60–69) n=481 | 40% (35–46) n=288 | 18% (12–26) n=108 |
| Alt Cunningham: Soulkiller Architect | ability | 1121 | 45% (41–48) n=695 | 2798 → 1121 | 60% | 20 / 173 / 928 | 62% (58–67) n=452 | 37% (30–46) n=142 | 6% (4–9) n=301 |
| V: Streetkid | attacked | 1115 | 50% (46–53) n=744 | 1384 → 1115 | 19% | 50 / 448 / 617 | 65% (61–69) n=501 | 52% (43–61) n=123 | 19% (15–25) n=212 |
| Meredith Stout: Stone Cold Corpo | played | 1078 | 52% (49–56) n=740 | 2088 → 1056 | 49% | 375 / 356 / 347 | 61% (56–66) n=427 | 47% (41–52) n=325 | 21% (15–28) n=150 |
| Maman Brigitte: Spirit of Death | attacked | 951 | 61% (57–65) n=518 | 1168 → 890 | 24% | 0 / 493 / 458 | 75% (70–79) n=353 | 60% (52–68) n=145 | 42% (35–50) n=161 |
| Meredith Stout: Stone Cold Corpo | attacked | 944 | 54% (50–59) n=482 | 1263 → 879 | 30% | 144 / 423 / 377 | 67% (62–72) n=328 | 56% (49–62) n=208 | 28% (21–37) n=114 |
| Wakako Okada: Peace and Harmony | ability | 943 | 46% (42–49) n=619 | 2784 → 943 | 66% | 33 / 245 / 665 | 62% (57–67) n=428 | 28% (20–37) n=112 | 2% (1–6) n=202 |
| Maman Brigitte: Spirit of Death | played | 922 | 56% (52–60) n=698 | 1527 → 920 | 40% | 397 / 273 / 252 | 70% (65–74) n=405 | 49% (43–55) n=256 | 17% (11–24) n=130 |
| Industrial Assembly | sold | 901 | 51% (47–55) n=660 | 1390 → 901 | 35% | 479 / 235 / 187 | 63% (58–68) n=369 | 43% (37–49) n=256 | 19% (13–27) n=122 |
| V: Streetkid | Go Solo (self-paid 788) | 788 | 50% (46–53) n=788 | 1412 → 788 | 44% | 56 / 428 / 304 | 63% (59–67) n=493 | 41% (33–49) n=128 | 17% (12–24) n=167 |
| V: Streetkid | called | 782 | 55% (51–58) n=782 | 782 → 782 | 0% | 212 / 456 / 114 | 64% (59–68) n=525 | 44% (37–51) n=183 | 18% (11–28) n=74 |
| Alt Cunningham: Soulkiller Architect | called | 759 | 54% (50–57) n=759 | 759 → 759 | 0% | 211 / 418 / 130 | 62% (58–66) n=543 | 41% (33–49) n=155 | 15% (8–26) n=61 |
| Floor It | sold | 741 | 52% (48–56) n=582 | 1243 → 741 | 40% | 356 / 203 / 182 | 64% (58–69) n=305 | 50% (44–57) n=217 | 17% (11–24) n=120 |
| Trust No One | sold | 740 | 53% (49–57) n=591 | 1313 → 740 | 44% | 319 / 215 / 206 | 66% (61–71) n=308 | 46% (40–53) n=223 | 22% (16–30) n=123 |

(29 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22837 | 7% | 0 / 1856 / 5444 / 9133 / 6275 / 129 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3766 | 44% | 546 / 1057 / 1525 / 622 / 16 / 0 |
| card/search | 2562 | 54% | 235 / 592 / 1661 / 73 / 1 / 0 |
| react | 2519 | 65% | 0 / 1629 / 861 / 29 / 0 / 0 |
| unit/bottomdeck | 1609 | 88% | 1294 / 210 / 105 / 0 / 0 / 0 |
| gigValue/adjust | 1530 | 16% | 0 / 35 / 138 / 166 / 850 / 341 |
| card/discard | 1395 | 48% | 242 / 466 / 648 / 39 / 0 / 0 |
| mode/mode | 1222 | 73% | 0 / 915 / 307 / 0 / 0 / 0 |
| unit/weaken | 1010 | 69% | 426 / 305 / 271 / 8 / 0 / 0 |
| mulligan | 968 | 38% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/playFromTrash | 832 | 57% | 203 / 239 / 356 / 34 / 0 / 0 |
| yesno/discardFor | 678 | 99% | 0 / 678 / 0 / 0 / 0 / 0 |
| card/freePlay | 589 | 53% | 0 / 82 / 376 / 129 / 2 / 0 |
| unit/defeat | 203 | 56% | 10 / 34 / 126 / 33 / 0 / 0 |
| unit/cantAttack | 139 | 53% | 34 / 54 / 51 / 0 / 0 / 0 |
| unit/sacrifice | 89 | 92% | 61 / 20 / 8 / 0 / 0 / 0 |
| yesno/draw | 43 | 100% | 0 / 43 / 0 / 0 / 0 / 0 |
| unit/call | 42 | 100% | 0 / 17 / 25 / 0 / 0 / 0 |
| mode/foolOnTheHill | 6 | 67% | 0 / 6 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2223 attacks. Reacted to 757 (deck won 47% (43–52) n=556): stole 292, stoleNothing 4, attackerGone 37, targetGone 376, bothGone 48. Let 1466 resolve (46% (42–50) n=591): stole 1004, stoleNothing 14, attackerGone 4, targetGone 429, bothGone 15. Choices: call 446, endReact 1647, block 368, play 58.

## Showdown week Dec 3 #20: Smasher / V / Padre (RRG) — 968 games, 54% won, 43642 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1346 | 59% (55–63) n=567 | 1570 → 1225 | 22% | 122 / 526 / 698 | 80% (75–84) n=281 | 60% (53–66) n=205 | 53% (48–58) n=370 |
| Animals Wrecker | attacked | 1159 | 69% (65–73) n=509 | 1126 → 1068 | 5% | 0 / 317 / 842 | 87% (82–91) n=236 | 85% (78–90) n=121 | 63% (58–68) n=365 |
| V: Streetkid | attacked | 936 | 45% (41–49) n=563 | 1124 → 936 | 17% | 123 / 318 / 495 | 60% (54–65) n=309 | 52% (42–62) n=88 | 30% (25–36) n=276 |
| Yorinobu Arasaka: Steel Dragon | attacked | 873 | 67% (63–71) n=503 | 857 → 797 | 7% | 0 / 0 / 873 | 90% (87–93) n=284 | 75% (65–83) n=85 | 51% (45–57) n=285 |
| Yorinobu Arasaka: Steel Dragon | played | 869 | 59% (56–63) n=662 | 1105 → 869 | 21% | 0 / 341 / 528 | 77% (70–82) n=213 | 63% (52–73) n=84 | 51% (46–56) n=429 |
| 6th Street Recruits | attacked | 865 | 60% (55–65) n=438 | 1107 → 829 | 25% | 76 / 319 / 470 | 80% (74–85) n=201 | 61% (52–69) n=135 | 54% (48–60) n=271 |
| Peace Offering | sold | 846 | 53% (49–57) n=642 | 1838 → 846 | 54% | 318 / 328 / 200 | 58% (52–63) n=284 | 50% (43–57) n=200 | 48% (42–54) n=264 |
| Animals Wrecker | played | 839 | 59% (55–62) n=651 | 1237 → 839 | 32% | 0 / 581 / 258 | 71% (65–76) n=227 | 61% (52–69) n=133 | 51% (46–56) n=378 |
| Pepe Najarro: Working Doubles | played | 836 | 56% (52–60) n=621 | 1594 → 825 | 48% | 467 / 179 / 190 | 66% (60–71) n=287 | 53% (47–58) n=270 | 39% (32–47) n=143 |
| Padre: Man of the Cross | ability | 799 | 46% (42–50) n=569 | 3107 → 799 | 74% | 11 / 156 / 632 | 72% (67–77) n=311 | 21% (13–31) n=82 | 17% (13–22) n=272 |
| Memory Relapse | sold | 759 | 58% (54–62) n=573 | 2520 → 759 | 70% | 105 / 321 / 333 | 69% (63–75) n=223 | 59% (50–68) n=113 | 49% (43–54) n=317 |
| Adam Smasher: Ender of Legends | called | 750 | 55% (51–58) n=750 | 750 → 750 | 0% | 324 / 223 / 203 | 64% (59–68) n=482 | 44% (36–52) n=139 | 33% (25–41) n=129 |
| Industrial Assembly | sold | 746 | 52% (48–56) n=577 | 1669 → 746 | 55% | 221 / 297 / 228 | 63% (57–69) n=217 | 49% (42–57) n=173 | 46% (41–52) n=278 |
| V: Streetkid | called | 733 | 53% (50–57) n=733 | 733 → 733 | 0% | 366 / 212 / 155 | 60% (55–64) n=452 | 45% (37–53) n=134 | 41% (33–49) n=147 |
| Bonnie and Clyde | sold | 690 | 54% (50–58) n=543 | 2734 → 690 | 75% | 68 / 217 / 405 | 70% (63–76) n=195 | 58% (49–67) n=112 | 44% (38–49) n=300 |

(34 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1828 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24384 | 9% | 0 / 2096 / 6393 / 8855 / 6779 / 261 |
| gig/steal | 5177 | 28% | 244 / 647 / 2355 / 1905 / 26 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2030 | 60% | 0 / 1357 / 670 / 3 / 0 / 0 |
| unit/defeat | 1061 | 66% | 350 / 365 / 333 / 13 / 0 / 0 |
| gigValue/setGig | 997 | 10% | 0 / 2 / 16 / 87 / 303 / 589 |
| mulligan | 968 | 17% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 924 | 58% | 273 / 312 / 291 / 48 / 0 / 0 |
| mode/mode | 901 | 55% | 0 / 901 / 0 / 0 / 0 / 0 |
| card/playFree | 847 | 48% | 0 / 144 / 642 / 61 / 0 / 0 |
| unit/spend | 804 | 80% | 498 / 220 / 85 / 1 / 0 / 0 |
| gigValue/adjust | 543 | 7% | 0 / 19 / 149 / 26 / 98 / 251 |
| unit/equip | 516 | 89% | 59 / 183 / 239 / 35 / 0 / 0 |
| unit/ready | 377 | 92% | 0 / 306 / 71 / 0 / 0 / 0 |
| unit/sacrifice | 101 | 89% | 74 / 16 / 11 / 0 / 0 / 0 |
| card/discard | 71 | 41% | 9 / 17 / 42 / 3 / 0 / 0 |
| unit/pump | 44 | 80% | 14 / 24 / 6 / 0 / 0 / 0 |
| yesno/draw | 12 | 100% | 0 / 12 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 9 | 44% | 0 / 9 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 4 | 25% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 1881 attacks. Reacted to 763 (deck won 48% (44–52) n=560): stole 413, stoleNothing 1, attackerGone 39, targetGone 267, bothGone 43. Let 1118 resolve (56% (51–60) n=486): stole 807, stoleNothing 11, attackerGone 11, targetGone 242, bothGone 47. Choices: endReact 1210, call 554, block 223, play 43.

## Showdown week Dec 3 #21: V / Jackie / Padre (RGG) — 968 games, 65% won, 43436 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| MaxTac AV | attacked | 1390 | 71% (67–75) n=505 | 1402 → 1265 | 10% | 0 / 640 / 750 | 84% (80–88) n=348 | 72% (64–79) n=140 | 64% (58–69) n=274 |
| Jackie Welles: Mama's Favorite | attacked | 1087 | 61% (57–65) n=593 | 1189 → 1087 | 9% | 0 / 391 / 696 | 78% (74–82) n=378 | 63% (54–71) n=123 | 41% (35–47) n=251 |
| Padre: Man of the Cross | ability | 936 | 54% (50–58) n=582 | 2676 → 936 | 65% | 9 / 134 / 793 | 73% (68–77) n=401 | 26% (19–34) n=131 | 16% (12–22) n=211 |
| Memory Relapse | sold | 931 | 63% (59–67) n=669 | 2348 → 931 | 60% | 155 / 395 / 381 | 71% (66–75) n=352 | 62% (54–69) n=178 | 51% (45–57) n=263 |
| Peace Offering | sold | 896 | 64% (60–67) n=674 | 1697 → 896 | 47% | 323 / 370 / 203 | 73% (68–78) n=350 | 59% (52–65) n=221 | 49% (42–56) n=210 |
| MaxTac Squadron | attacked | 857 | 63% (59–68) n=443 | 1047 → 782 | 25% | 101 / 345 / 411 | 80% (75–85) n=240 | 59% (52–66) n=174 | 51% (44–58) n=184 |
| Sandevistan | sold | 832 | 64% (60–67) n=631 | 1071 → 832 | 22% | 458 / 206 / 168 | 74% (69–78) n=325 | 55% (49–61) n=253 | 54% (45–62) n=134 |
| MaxTac AV | played | 822 | 65% (61–69) n=624 | 1311 → 822 | 37% | 388 / 220 / 214 | 76% (71–80) n=350 | 62% (56–69) n=215 | 41% (33–49) n=149 |
| MaxTac Squadron | played | 809 | 65% (61–68) n=614 | 1840 → 755 | 59% | 327 / 222 / 260 | 77% (71–81) n=290 | 57% (51–63) n=256 | 46% (38–55) n=130 |
| Johnny Silverhand: Never Stop Fighting | attacked | 806 | 77% (72–81) n=317 | 553 → 520 | 6% | 0 / 168 / 638 | 93% (89–96) n=210 | 90% (81–95) n=77 | 60% (52–68) n=142 |
| V: Streetkid | attacked | 789 | 57% (52–61) n=488 | 942 → 789 | 16% | 71 / 201 / 517 | 73% (68–77) n=305 | 63% (53–72) n=97 | 33% (26–40) n=187 |
| Meredith Stout: Stone Cold Corpo | played | 783 | 62% (58–66) n=593 | 2473 → 765 | 69% | 182 / 234 / 367 | 74% (68–78) n=292 | 60% (53–66) n=203 | 43% (36–49) n=200 |
| Pepe Najarro: Working Doubles | attacked | 755 | 69% (64–73) n=350 | 904 → 734 | 19% | 94 / 317 / 344 | 84% (78–88) n=206 | 69% (61–76) n=139 | 60% (52–67) n=158 |
| Jackie Welles: Mama's Favorite | called | 707 | 64% (61–68) n=707 | 707 → 707 | 0% | 262 / 256 / 189 | 73% (69–77) n=439 | 54% (46–62) n=145 | 46% (37–54) n=123 |
| V: Streetkid | called | 682 | 63% (59–67) n=682 | 682 → 682 | 0% | 266 / 211 / 205 | 75% (71–79) n=415 | 46% (39–54) n=155 | 41% (32–50) n=112 |

(32 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1690 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23281 | 7% | 0 / 2167 / 6140 / 8852 / 6011 / 111 |
| gig/steal | 4716 | 37% | 376 / 877 / 2276 / 1178 / 9 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2865 | 61% | 0 / 1820 / 1025 / 20 / 0 / 0 |
| gigValue/setGig | 1062 | 7% | 0 / 1 / 10 / 78 / 272 / 701 |
| mulligan | 968 | 18% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/equip | 902 | 82% | 257 / 292 / 334 / 19 / 0 / 0 |
| mode/mode | 864 | 61% | 0 / 864 / 0 / 0 / 0 / 0 |
| unit/ready | 856 | 60% | 332 / 382 / 142 / 0 / 0 / 0 |
| gig/swapGive | 820 | 33% | 0 / 23 / 608 / 188 / 1 / 0 |
| gig/swapTake | 680 | 55% | 161 / 213 / 196 / 107 / 3 / 0 |
| unit/defeat | 631 | 60% | 228 / 180 / 221 / 2 / 0 / 0 |
| unit/spend | 609 | 75% | 343 / 184 / 82 / 0 / 0 / 0 |
| yesno/replaceDefeat | 549 | 13% | 0 / 549 / 0 / 0 / 0 / 0 |
| card/search | 489 | 81% | 309 / 87 / 61 / 32 / 0 / 0 |
| card/discard | 135 | 44% | 30 / 24 / 77 / 4 / 0 / 0 |
| unit/sacrifice | 94 | 77% | 49 / 21 / 24 / 0 / 0 / 0 |
| unit/pump | 27 | 70% | 5 / 11 / 11 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 43% | 0 / 7 / 0 / 0 / 0 / 0 |
| yesno/draw | 7 | 100% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2504 attacks. Reacted to 935 (deck won 57% (53–61) n=620): fizzled 21, stole 310, stoleNothing 1, attackerGone 43, targetGone 511, bothGone 49. Let 1569 resolve (63% (59–67) n=635): stole 1093, stoleNothing 5, attackerGone 16, targetGone 354, bothGone 92, noneGone 9. Choices: endReact 1757, call 539, block 519, ability 23, play 27.

## Showdown week Dec 3 #22: Smasher / River / Viktor (RYY) — 968 games, 57% won, 45657 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Johnny Silverhand: Never Stop Fighting | attacked | 1123 | 69% (65–73) n=448 | 832 → 757 | 9% | 0 / 196 / 927 | 87% (82–90) n=269 | 80% (71–86) n=104 | 55% (49–62) n=224 |
| Mandibular Upgrade | sold | 1054 | 58% (54–61) n=725 | 1177 → 1054 | 10% | 546 / 234 / 274 | 66% (62–71) n=395 | 49% (43–55) n=273 | 47% (40–54) n=199 |
| Rockn' Rockerboy | attacked | 1036 | 66% (61–70) n=427 | 1075 → 981 | 9% | 0 / 465 / 571 | 79% (74–84) n=257 | 63% (55–71) n=126 | 53% (47–60) n=216 |
| Meredith Stout: Stone Cold Corpo | played | 970 | 56% (53–60) n=700 | 2037 → 955 | 53% | 198 / 424 / 348 | 64% (59–69) n=354 | 50% (43–56) n=220 | 49% (43–55) n=246 |
| 6th Street Recruits | attacked | 944 | 64% (59–68) n=426 | 1066 → 899 | 16% | 114 / 378 / 452 | 74% (68–79) n=238 | 66% (59–73) n=161 | 59% (53–66) n=217 |
| Zetatech Faceplate | sold | 934 | 57% (53–60) n=675 | 2472 → 934 | 62% | 161 / 382 / 391 | 68% (63–73) n=330 | 51% (44–58) n=189 | 46% (41–52) n=276 |
| Johnny Silverhand: Never Stop Fighting | played | 792 | 59% (55–63) n=631 | 1679 → 792 | 53% | 0 / 440 / 352 | 69% (64–74) n=328 | 53% (44–62) n=114 | 47% (41–53) n=259 |
| Viktor Vektor: Sit Down and Relax | called | 758 | 56% (52–59) n=758 | 763 → 758 | 1% | 289 / 292 / 177 | 65% (60–69) n=485 | 38% (31–46) n=147 | 43% (35–52) n=126 |
| Adam Smasher: Ender of Legends | called | 732 | 55% (51–59) n=732 | 732 → 732 | 0% | 252 / 244 / 236 | 63% (58–67) n=479 | 41% (32–50) n=120 | 41% (33–49) n=133 |
| Adam Smasher: Ender of Legends | attacked | 731 | 56% (51–60) n=563 | 795 → 731 | 8% | 0 / 0 / 731 | 85% (81–89) n=266 | 67% (58–75) n=113 | 28% (23–33) n=272 |
| River Ward: Detective on the Hunt | called | 707 | 54% (50–58) n=707 | 729 → 707 | 3% | 254 / 289 / 164 | 63% (59–67) n=471 | 41% (33–50) n=133 | 28% (20–38) n=103 |
| Arasaka Emergency Radioport | sold | 707 | 59% (54–62) n=581 | 1322 → 707 | 47% | 227 / 246 / 234 | 68% (62–73) n=270 | 57% (50–65) n=174 | 46% (39–53) n=195 |
| Mantis Blades | sold | 680 | 53% (49–57) n=553 | 1309 → 680 | 48% | 349 / 144 / 187 | 59% (53–65) n=284 | 49% (42–56) n=189 | 42% (34–51) n=135 |
| Dexter DeShawn: One Last Chance | attacked | 671 | 59% (54–64) n=360 | 821 → 637 | 22% | 88 / 258 / 325 | 70% (63–76) n=203 | 53% (44–62) n=119 | 49% (41–56) n=164 |
| Rockn' Rockerboy | played | 666 | 59% (54–63) n=547 | 934 → 665 | 29% | 266 / 223 / 177 | 71% (65–76) n=290 | 49% (41–56) n=173 | 42% (34–50) n=146 |

(34 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24491 | 9% | 0 / 1944 / 6616 / 10662 / 5136 / 133 |
| gig/steal | 4685 | 35% | 448 / 879 / 2042 / 1303 / 13 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3064 | 65% | 0 / 1814 / 1231 / 19 / 0 / 0 |
| unit/equip | 2329 | 75% | 372 / 475 / 1273 / 209 / 0 / 0 |
| gigValue/adjust | 2064 | 18% | 0 / 0 / 143 / 351 / 1108 / 462 |
| card/search | 1983 | 69% | 0 / 731 / 1233 / 16 / 3 / 0 |
| mulligan | 968 | 11% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 586 | 42% | 66 / 141 / 356 / 23 / 0 / 0 |
| card/playFree | 546 | 90% | 322 / 173 / 51 / 0 / 0 / 0 |
| card/trash | 463 | 53% | 0 / 463 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 412 | 56% | 150 / 144 / 118 / 0 / 0 / 0 |
| card/discard | 78 | 51% | 23 / 19 / 36 / 0 / 0 / 0 |
| unit/call | 73 | 100% | 0 / 22 / 51 / 0 / 0 / 0 |
| yesno/call | 22 | 100% | 0 / 22 / 0 / 0 / 0 / 0 |
| yesno/draw | 14 | 100% | 0 / 14 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 80% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 50% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2675 attacks. Reacted to 918 (deck won 51% (47–55) n=620): stole 332, stoleNothing 1, attackerGone 36, targetGone 502, bothGone 47. Let 1757 resolve (53% (50–57) n=703): stole 1319, stoleNothing 10, attackerGone 8, targetGone 321, bothGone 99. Choices: endReact 1989, call 413, block 507, ability 155.

## Showdown week Dec 3 #23: V / River / Viktor (RYY) — 968 games, 47% won, 42946 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1291 | 50% (46–54) n=543 | 1413 → 1197 | 15% | 154 / 542 / 595 | 65% (59–70) n=294 | 52% (45–58) n=198 | 41% (36–47) n=306 |
| V: Streetkid | attacked | 1205 | 43% (40–47) n=722 | 1469 → 1205 | 18% | 104 / 411 / 690 | 58% (53–63) n=410 | 48% (40–56) n=145 | 25% (21–31) n=314 |
| Mandibular Upgrade | sold | 1034 | 46% (42–50) n=728 | 1165 → 1034 | 11% | 546 / 236 / 252 | 56% (51–61) n=372 | 41% (35–47) n=278 | 31% (25–38) n=200 |
| Zetatech Faceplate | sold | 1024 | 46% (42–50) n=730 | 2405 → 1024 | 57% | 218 / 431 / 375 | 57% (52–62) n=366 | 37% (30–44) n=190 | 35% (30–41) n=313 |
| Johnny Silverhand: Never Stop Fighting | attacked | 1013 | 61% (56–65) n=416 | 755 → 683 | 10% | 0 / 159 / 854 | 81% (76–85) n=251 | 72% (61–81) n=76 | 40% (33–47) n=196 |
| Meredith Stout: Stone Cold Corpo | played | 1002 | 47% (43–51) n=709 | 2087 → 985 | 53% | 276 / 306 / 420 | 61% (56–66) n=317 | 44% (38–50) n=251 | 31% (26–37) n=281 |
| 6th Street Recruits | played | 952 | 48% (44–52) n=691 | 1436 → 936 | 35% | 440 / 236 / 276 | 58% (53–63) n=351 | 43% (38–49) n=291 | 30% (23–38) n=157 |
| River Ward: Detective on the Hunt | ability | 911 | 45% (41–49) n=565 | 3043 → 911 | 70% | 92 / 217 / 602 | 64% (58–68) n=340 | 23% (15–33) n=88 | 25% (20–30) n=271 |
| Secondhand Bombus | played | 860 | 44% (41–48) n=655 | 2667 → 826 | 69% | 86 / 364 / 410 | 60% (55–65) n=400 | 27% (20–36) n=125 | 20% (15–26) n=200 |
| Johnny Silverhand: Never Stop Fighting | played | 792 | 47% (43–51) n=615 | 1641 → 792 | 52% | 0 / 374 / 418 | 67% (61–72) n=303 | 47% (37–56) n=105 | 26% (21–31) n=290 |
| V: Streetkid | Go Solo (self-paid 790) | 790 | 44% (40–47) n=790 | 1423 → 790 | 44% | 119 / 301 / 370 | 56% (51–61) n=396 | 46% (36–55) n=103 | 26% (21–31) n=291 |
| V: Streetkid | called | 789 | 48% (44–51) n=789 | 789 → 789 | 0% | 354 / 272 / 163 | 57% (53–61) n=537 | 29% (22–37) n=128 | 27% (20–35) n=124 |
| River Ward: Detective on the Hunt | called | 781 | 47% (43–50) n=781 | 781 → 781 | 0% | 377 / 204 / 200 | 58% (54–62) n=519 | 30% (23–37) n=149 | 17% (11–25) n=113 |
| Viktor Vektor: Sit Down and Relax | called | 772 | 48% (44–51) n=772 | 772 → 772 | 0% | 330 / 266 / 176 | 58% (54–62) n=510 | 27% (20–34) n=149 | 29% (22–38) n=113 |
| Mantis Blades | sold | 771 | 45% (41–49) n=590 | 1408 → 771 | 45% | 392 / 176 / 203 | 55% (49–61) n=271 | 45% (38–51) n=222 | 26% (20–33) n=171 |

(31 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1423 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24226 | 9% | 0 / 1964 / 6227 / 9726 / 6097 / 212 |
| gig/steal | 4430 | 37% | 490 / 848 / 1814 / 1258 / 20 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3478 | 69% | 0 / 2205 / 1262 / 11 / 0 / 0 |
| unit/equip | 1951 | 81% | 288 / 450 / 1103 / 110 / 0 / 0 |
| card/search | 1789 | 75% | 231 / 644 / 864 / 41 / 9 / 0 |
| mulligan | 968 | 15% | 0 / 968 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 605 | 9% | 0 / 0 / 1 / 38 / 259 / 307 |
| card/playFree | 588 | 94% | 368 / 181 / 39 / 0 / 0 / 0 |
| card/trash | 421 | 51% | 0 / 421 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 318 | 55% | 119 / 122 / 77 / 0 / 0 / 0 |
| unit/defeat | 205 | 54% | 19 / 34 / 119 / 33 / 0 / 0 |
| card/discard | 71 | 38% | 8 / 21 / 37 / 5 / 0 / 0 |
| yesno/draw | 12 | 100% | 0 / 12 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 10 | 80% | 0 / 10 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 3086 attacks. Reacted to 940 (deck won 38% (34–42) n=608): stole 322, attackerGone 41, targetGone 540, bothGone 32, noneGone 5. Let 2146 resolve (44% (41–48) n=729): stole 1576, stoleNothing 18, attackerGone 10, targetGone 433, bothGone 109. Choices: block 564, endReact 2385, call 394, ability 135.

## Showdown week Dec 3 #24: Smasher / River / Viktor (RYY) — 968 games, 52% won, 43738 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1286 | 55% (51–59) n=551 | 1404 → 1193 | 15% | 155 / 519 / 612 | 71% (66–76) n=298 | 50% (44–57) n=212 | 47% (42–53) n=287 |
| Mandibular Upgrade | sold | 1176 | 52% (48–55) n=774 | 1300 → 1176 | 10% | 581 / 261 / 334 | 63% (58–67) n=425 | 42% (36–48) n=301 | 46% (40–53) n=226 |
| Johnny Silverhand: Never Stop Fighting | attacked | 1046 | 65% (60–69) n=422 | 801 → 710 | 11% | 0 / 151 / 895 | 83% (78–87) n=242 | 74% (65–82) n=101 | 51% (44–57) n=215 |
| Zetatech Faceplate | sold | 1040 | 50% (47–54) n=716 | 2296 → 1040 | 55% | 239 / 422 / 379 | 65% (60–70) n=340 | 45% (38–52) n=202 | 38% (32–43) n=325 |
| 6th Street Recruits | played | 917 | 53% (49–57) n=674 | 1416 → 902 | 36% | 417 / 306 / 194 | 64% (59–69) n=352 | 43% (37–49) n=264 | 39% (32–47) n=164 |
| Sketchy Ripper | played | 913 | 52% (48–55) n=665 | 1591 → 878 | 45% | 520 / 171 / 222 | 64% (59–69) n=387 | 39% (33–45) n=253 | 20% (13–28) n=117 |
| Jackie Welles: Ride or Die Choom | attacked | 880 | 61% (57–66) n=438 | 854 → 813 | 5% | 0 / 161 / 719 | 84% (78–88) n=207 | 84% (75–90) n=91 | 48% (42–54) n=279 |
| Rockn' Rockerboy | attacked | 856 | 57% (52–62) n=373 | 909 → 818 | 10% | 0 / 389 / 467 | 71% (65–77) n=213 | 66% (56–75) n=88 | 47% (40–53) n=208 |
| Sketchy Ripper | attacked | 812 | 54% (49–59) n=459 | 1402 → 765 | 45% | 205 / 299 / 308 | 69% (63–74) n=269 | 45% (37–53) n=136 | 43% (36–51) n=182 |
| Jackie Welles: Ride or Die Choom | played | 775 | 52% (48–56) n=602 | 1640 → 775 | 53% | 0 / 414 / 361 | 68% (62–73) n=302 | 38% (30–48) n=112 | 38% (32–44) n=269 |
| Satori: Sword of Saburo | sold | 774 | 52% (48–56) n=602 | 2150 → 774 | 64% | 204 / 316 / 254 | 64% (59–70) n=280 | 44% (37–52) n=178 | 39% (33–46) n=221 |
| Adrenaline Converter | sold | 755 | 55% (50–59) n=587 | 1720 → 755 | 56% | 284 / 236 / 235 | 69% (63–74) n=284 | 43% (37–51) n=184 | 45% (38–52) n=201 |
| Mantis Blades | sold | 746 | 51% (47–55) n=584 | 1383 → 746 | 46% | 347 / 163 / 236 | 65% (60–71) n=278 | 44% (38–51) n=209 | 33% (26–40) n=159 |
| Adam Smasher: Ender of Legends | called | 737 | 49% (45–52) n=737 | 737 → 737 | 0% | 272 / 234 / 231 | 60% (56–65) n=461 | 29% (22–36) n=147 | 30% (23–39) n=129 |
| Johnny Silverhand: Never Stop Fighting | played | 737 | 56% (52–60) n=583 | 1562 → 737 | 53% | 0 / 395 / 342 | 71% (65–76) n=281 | 46% (36–55) n=101 | 43% (37–49) n=270 |

(32 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24422 | 8% | 0 / 1957 / 6693 / 10719 / 4913 / 140 |
| gig/steal | 4755 | 35% | 414 / 811 / 2016 / 1496 / 18 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2972 | 62% | 0 / 1735 / 1231 / 6 / 0 / 0 |
| unit/equip | 2075 | 74% | 369 / 450 / 1053 / 203 / 0 / 0 |
| card/search | 2023 | 76% | 0 / 961 / 1053 / 9 / 0 / 0 |
| mulligan | 968 | 18% | 0 / 968 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 722 | 12% | 0 / 0 / 2 / 55 / 310 / 355 |
| unit/defeat | 543 | 44% | 65 / 111 / 344 / 23 / 0 / 0 |
| card/playFree | 465 | 94% | 301 / 132 / 32 / 0 / 0 / 0 |
| card/trash | 445 | 53% | 0 / 445 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 381 | 63% | 147 / 153 / 80 / 1 / 0 / 0 |
| card/discard | 76 | 57% | 19 / 28 / 26 / 3 / 0 / 0 |
| yesno/draw | 10 | 100% | 0 / 10 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 57% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2611 attacks. Reacted to 950 (deck won 47% (43–51) n=621): stole 339, stoleNothing 1, attackerGone 7, targetGone 573, bothGone 29, noneGone 1. Let 1661 resolve (48% (44–52) n=642): stole 1270, stoleNothing 11, attackerGone 1, targetGone 280, bothGone 99. Choices: block 540, call 465, endReact 1844, ability 123.

## Showdown week Dec 3 #25: V / Jackie / Padre (RGG) — 968 games, 63% won, 44035 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| MaxTac AV | attacked | 1481 | 69% (65–72) n=546 | 1492 → 1371 | 8% | 0 / 672 / 809 | 80% (76–84) n=352 | 77% (70–83) n=154 | 63% (57–68) n=315 |
| Jackie Welles: Mama's Favorite | attacked | 1056 | 57% (52–60) n=591 | 1147 → 1056 | 8% | 0 / 367 / 689 | 74% (69–78) n=333 | 68% (59–75) n=127 | 41% (35–47) n=274 |
| Padre: Man of the Cross | ability | 979 | 52% (48–56) n=595 | 2854 → 979 | 66% | 13 / 135 / 831 | 73% (68–77) n=392 | 22% (16–29) n=144 | 19% (15–25) n=221 |
| MaxTac AV | played | 859 | 63% (60–67) n=654 | 1417 → 859 | 39% | 379 / 236 / 244 | 73% (68–77) n=370 | 65% (58–71) n=212 | 36% (29–43) n=169 |
| Pepe Najarro: Working Doubles | attacked | 858 | 65% (60–70) n=380 | 980 → 828 | 16% | 118 / 350 / 390 | 80% (74–85) n=219 | 64% (56–71) n=155 | 56% (48–63) n=178 |
| Sandevistan | sold | 837 | 63% (59–66) n=632 | 1183 → 837 | 29% | 451 / 222 / 164 | 69% (64–74) n=346 | 56% (49–62) n=216 | 53% (45–60) n=166 |
| V: Streetkid | attacked | 819 | 56% (52–60) n=520 | 966 → 819 | 15% | 98 / 193 / 528 | 71% (65–75) n=309 | 69% (60–77) n=101 | 38% (31–44) n=210 |
| V: Streetkid | called | 766 | 61% (57–64) n=766 | 766 → 766 | 0% | 317 / 250 / 199 | 67% (63–71) n=485 | 49% (41–56) n=172 | 50% (40–59) n=109 |
| Johnny Silverhand: Never Stop Fighting | attacked | 766 | 74% (69–78) n=302 | 524 → 496 | 5% | 0 / 155 / 611 | 91% (86–95) n=176 | 76% (65–84) n=78 | 59% (51–67) n=149 |
| Jackie Welles: Mama's Favorite | called | 710 | 61% (57–64) n=710 | 710 → 710 | 0% | 241 / 288 / 181 | 68% (63–72) n=448 | 49% (40–57) n=131 | 49% (40–57) n=131 |
| Padre: Man of the Cross | called | 681 | 65% (61–68) n=681 | 681 → 681 | 0% | 279 / 251 / 151 | 72% (67–76) n=423 | 58% (50–66) n=132 | 48% (39–56) n=126 |
| Mantis Blades | sold | 681 | 61% (57–65) n=544 | 1082 → 681 | 37% | 435 / 108 / 138 | 69% (63–74) n=299 | 57% (50–63) n=204 | 44% (35–54) n=95 |
| Satori: Sword of Saburo | sold | 624 | 59% (55–64) n=507 | 1682 → 624 | 63% | 230 / 225 / 169 | 65% (58–70) n=231 | 62% (55–69) n=165 | 48% (40–56) n=156 |
| Jackie Welles: Mama's Favorite | Go Solo (self-paid 616) | 616 | 57% (53–61) n=616 | 1304 → 616 | 53% | 0 / 301 / 315 | 69% (63–74) n=256 | 62% (52–71) n=95 | 43% (38–49) n=265 |
| MaxTac Squadron | attacked | 608 | 63% (58–68) n=361 | 761 → 581 | 24% | 73 / 216 / 319 | 78% (71–83) n=180 | 66% (58–74) n=119 | 57% (49–64) n=164 |

(38 more card uses in the JSON report.)

Legal but never taken: Jackie Welles: Mama's Favorite (Legend play, legal in 1304 turns), V: Streetkid (Legend play, legal in 1819 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23781 | 6% | 0 / 2347 / 6296 / 8698 / 6292 / 148 |
| gig/steal | 4782 | 33% | 400 / 860 / 2208 / 1300 / 14 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2450 | 61% | 0 / 1566 / 877 / 7 / 0 / 0 |
| gigValue/setGig | 1071 | 7% | 0 / 3 / 16 / 56 / 242 / 754 |
| unit/equip | 988 | 83% | 250 / 336 / 366 / 36 / 0 / 0 |
| mulligan | 968 | 22% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/mode | 887 | 59% | 0 / 887 / 0 / 0 / 0 / 0 |
| gig/swapGive | 855 | 33% | 0 / 23 / 639 / 193 / 0 / 0 |
| unit/defeat | 728 | 59% | 263 / 232 / 227 / 6 / 0 / 0 |
| gig/swapTake | 716 | 51% | 163 / 203 / 223 / 122 / 5 / 0 |
| unit/ready | 670 | 60% | 221 / 338 / 111 / 0 / 0 / 0 |
| unit/spend | 618 | 77% | 347 / 187 / 83 / 1 / 0 / 0 |
| card/search | 568 | 82% | 366 / 100 / 66 / 34 / 2 / 0 |
| yesno/replaceDefeat | 438 | 16% | 0 / 438 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 387 | 9% | 0 / 16 / 87 / 12 / 116 / 156 |
| card/discard | 122 | 48% | 28 / 29 / 63 / 2 / 0 / 0 |
| unit/sacrifice | 111 | 83% | 75 / 22 / 13 / 1 / 0 / 0 |
| yesno/draw | 13 | 100% | 0 / 13 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 60% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 5 | 0% | 0 / 5 / 0 / 0 / 0 / 0 |

Reaction windows: 2183 attacks. Reacted to 815 (deck won 56% (52–60) n=592): fizzled 14, stole 299, stoleNothing 1, attackerGone 19, targetGone 447, bothGone 35. Let 1368 resolve (62% (58–66) n=588): stole 982, stoleNothing 12, attackerGone 11, targetGone 302, bothGone 60, noneGone 1. Choices: endReact 1505, call 489, block 438, ability 18.

## Showdown week Dec 3 #26: Smasher / River / Viktor (RYY) — 968 games, 55% won, 45843 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Johnny Silverhand: Never Stop Fighting | attacked | 1154 | 67% (63–71) n=463 | 860 → 777 | 10% | 0 / 205 / 949 | 83% (78–87) n=287 | 79% (69–86) n=94 | 53% (46–59) n=213 |
| Mandibular Upgrade | sold | 1153 | 53% (49–56) n=765 | 1268 → 1153 | 9% | 590 / 261 / 302 | 64% (59–68) n=404 | 46% (40–51) n=305 | 37% (31–44) n=222 |
| Rockn' Rockerboy | attacked | 956 | 65% (60–69) n=410 | 1002 → 921 | 8% | 0 / 414 / 542 | 83% (78–87) n=232 | 65% (56–74) n=110 | 52% (46–59) n=242 |
| Zetatech Faceplate | sold | 926 | 55% (52–59) n=687 | 2480 → 926 | 63% | 183 / 362 / 381 | 67% (62–72) n=335 | 50% (42–57) n=177 | 44% (38–49) n=295 |
| Sketchy Ripper | played | 891 | 51% (48–55) n=662 | 1646 → 868 | 47% | 438 / 212 / 241 | 64% (59–69) n=418 | 33% (26–40) n=190 | 26% (19–34) n=139 |
| 6th Street Recruits | attacked | 862 | 59% (54–64) n=385 | 982 → 822 | 16% | 93 / 358 / 411 | 72% (65–77) n=229 | 60% (51–68) n=137 | 49% (42–56) n=179 |
| Johnny Silverhand: Never Stop Fighting | played | 837 | 58% (54–62) n=643 | 1596 → 837 | 48% | 0 / 481 / 356 | 72% (67–77) n=345 | 51% (42–60) n=108 | 44% (38–50) n=282 |
| Dexter DeShawn: One Last Chance | attacked | 762 | 60% (55–65) n=378 | 974 → 714 | 27% | 78 / 292 / 392 | 72% (65–77) n=211 | 57% (49–66) n=129 | 49% (42–56) n=187 |
| Adam Smasher: Ender of Legends | called | 736 | 54% (50–57) n=736 | 736 → 736 | 0% | 254 / 253 / 229 | 67% (62–71) n=445 | 34% (27–42) n=155 | 33% (26–41) n=136 |
| Arasaka Emergency Radioport | sold | 735 | 55% (51–58) n=598 | 1337 → 735 | 45% | 272 / 226 / 237 | 67% (61–72) n=272 | 49% (42–56) n=186 | 43% (37–50) n=212 |
| Viktor Vektor: Sit Down and Relax | called | 711 | 54% (50–58) n=711 | 713 → 711 | 0% | 255 / 291 / 165 | 65% (60–69) n=443 | 36% (29–45) n=135 | 37% (29–45) n=133 |
| Adam Smasher: Ender of Legends | attacked | 698 | 53% (49–57) n=554 | 752 → 698 | 7% | 0 / 0 / 698 | 88% (83–91) n=231 | 68% (59–76) n=106 | 24% (20–30) n=283 |
| Sketchy Ripper | attacked | 692 | 54% (50–59) n=416 | 1325 → 668 | 50% | 149 / 253 / 290 | 69% (63–74) n=269 | 47% (36–57) n=86 | 35% (28–43) n=158 |
| River Ward: Detective on the Hunt | called | 691 | 54% (50–58) n=691 | 743 → 691 | 7% | 249 / 268 / 174 | 64% (59–68) n=435 | 36% (29–45) n=138 | 39% (31–48) n=118 |
| Mantis Blades | sold | 689 | 53% (49–57) n=554 | 1318 → 689 | 48% | 324 / 151 / 214 | 69% (63–74) n=291 | 37% (31–44) n=185 | 35% (28–44) n=136 |

(34 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24496 | 9% | 0 / 1855 / 6577 / 10810 / 5107 / 147 |
| gig/steal | 4583 | 35% | 439 / 871 / 1971 / 1288 / 14 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2929 | 64% | 0 / 1784 / 1142 / 3 / 0 / 0 |
| unit/equip | 2512 | 73% | 376 / 528 / 1376 / 232 / 0 / 0 |
| gigValue/adjust | 2214 | 16% | 0 / 0 / 136 / 382 / 1215 / 481 |
| card/search | 2090 | 69% | 0 / 844 / 1225 / 21 / 0 / 0 |
| mulligan | 968 | 13% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 575 | 46% | 68 / 155 / 334 / 18 / 0 / 0 |
| card/playFree | 549 | 90% | 317 / 166 / 64 / 2 / 0 / 0 |
| card/trash | 467 | 49% | 0 / 467 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 410 | 56% | 161 / 148 / 100 / 1 / 0 / 0 |
| card/discard | 70 | 60% | 20 / 15 / 35 / 0 / 0 / 0 |
| unit/call | 69 | 100% | 0 / 10 / 59 / 0 / 0 / 0 |
| yesno/call | 14 | 100% | 0 / 14 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 11 | 55% | 0 / 11 / 0 / 0 / 0 / 0 |
| yesno/draw | 11 | 100% | 0 / 11 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 2565 attacks. Reacted to 881 (deck won 47% (43–51) n=625): stole 359, stoleNothing 1, attackerGone 29, targetGone 469, bothGone 23. Let 1684 resolve (51% (47–55) n=671): stole 1269, stoleNothing 11, attackerGone 7, targetGone 326, bothGone 71. Choices: call 463, endReact 1876, block 428, ability 162.

## Showdown week Dec 3 #27: Alt / Jackie / Hanako (BBG) — 968 games, 53% won, 46655 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1545 | 57% (54–61) n=650 | 1611 → 1384 | 14% | 167 / 685 / 693 | 70% (66–74) n=422 | 58% (51–64) n=239 | 47% (42–53) n=305 |
| Pepe Najarro: Working Doubles | played | 1228 | 54% (51–57) n=810 | 1802 → 1209 | 33% | 505 / 390 / 333 | 66% (61–70) n=485 | 47% (41–52) n=335 | 29% (23–36) n=188 |
| Jacked-In Voodoo Boy | played | 1218 | 55% (51–58) n=772 | 1716 → 1127 | 34% | 530 / 351 / 337 | 65% (61–69) n=501 | 42% (36–48) n=244 | 31% (24–38) n=167 |
| Jacked-In Voodoo Boy | attacked | 1154 | 57% (53–61) n=575 | 1148 → 994 | 13% | 155 / 455 / 544 | 71% (66–75) n=387 | 51% (43–58) n=156 | 34% (28–41) n=215 |
| Alt Cunningham: Soulkiller Architect | ability | 1145 | 48% (44–51) n=709 | 3112 → 1123 | 64% | 13 / 324 / 808 | 66% (62–70) n=451 | 35% (27–44) n=111 | 15% (11–19) n=321 |
| Hanako Arasaka: Daughter of the Emperor | ability | 885 | 44% (40–48) n=573 | 3029 → 885 | 71% | 26 / 266 / 593 | 65% (60–70) n=327 | 28% (20–37) n=112 | 13% (9–17) n=264 |
| Chrome Reverie | sold | 849 | 53% (50–57) n=650 | 1461 → 849 | 42% | 399 / 204 / 246 | 65% (60–70) n=354 | 45% (38–52) n=205 | 37% (31–45) n=171 |
| Peace Offering | sold | 826 | 55% (51–59) n=634 | 1385 → 826 | 40% | 450 / 158 / 218 | 65% (60–70) n=335 | 50% (44–57) n=246 | 38% (30–47) n=136 |
| Trust No One | sold | 740 | 54% (50–58) n=582 | 1244 → 740 | 41% | 311 / 177 / 252 | 67% (62–72) n=293 | 49% (43–56) n=196 | 31% (25–38) n=173 |
| Alt Cunningham: Soulkiller Architect | called | 731 | 55% (51–58) n=731 | 731 → 731 | 0% | 266 / 388 / 77 | 64% (59–68) n=483 | 42% (35–50) n=160 | 30% (21–40) n=88 |
| Hanako Arasaka: Daughter of the Emperor | called | 723 | 55% (51–58) n=723 | 723 → 723 | 0% | 263 / 353 / 107 | 65% (60–69) n=495 | 37% (30–45) n=146 | 27% (18–37) n=82 |
| Jackie Welles: Pour One Out For Me | called | 717 | 56% (53–60) n=717 | 717 → 717 | 0% | 258 / 360 / 99 | 65% (61–69) n=494 | 42% (34–50) n=141 | 26% (17–36) n=82 |
| Nocturne OP55 N1 | sold | 700 | 52% (48–56) n=550 | 1811 → 700 | 61% | 215 / 273 / 212 | 63% (57–68) n=305 | 44% (36–52) n=140 | 33% (26–40) n=171 |
| Maman Brigitte: Spirit of Death | attacked | 675 | 59% (55–64) n=420 | 871 → 657 | 25% | 0 / 307 / 368 | 78% (73–83) n=244 | 71% (61–79) n=90 | 35% (28–42) n=171 |
| Maman Brigitte: Spirit of Death | played | 671 | 57% (53–61) n=570 | 1187 → 669 | 44% | 250 / 212 / 209 | 69% (64–74) n=302 | 52% (45–60) n=176 | 33% (26–41) n=141 |

(30 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 22792 | 7% | 0 / 2027 / 5791 / 9784 / 5085 / 105 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3840 | 38% | 359 / 799 / 1746 / 919 / 17 / 0 |
| unit/bottomdeck | 2040 | 77% | 1283 / 393 / 360 / 4 / 0 / 0 |
| gigValue/adjust | 2020 | 23% | 0 / 59 / 514 / 784 / 592 / 71 |
| react | 1704 | 50% | 0 / 1106 / 597 / 1 / 0 / 0 |
| card/search | 1642 | 52% | 0 / 329 / 1313 / 0 / 0 / 0 |
| card/discard | 1623 | 53% | 191 / 601 / 753 / 77 / 1 / 0 |
| mulligan | 968 | 31% | 0 / 968 / 0 / 0 / 0 / 0 |
| gig/swapGive | 885 | 38% | 36 / 76 / 417 / 355 / 1 / 0 |
| gig/swapTake | 885 | 31% | 52 / 118 / 406 / 302 / 7 / 0 |
| card/playFromTrash | 738 | 66% | 333 / 195 / 198 / 12 / 0 / 0 |
| unit/ready | 733 | 100% | 0 / 483 / 250 / 0 / 0 / 0 |
| card/freePlay | 524 | 57% | 0 / 144 / 316 / 64 / 0 / 0 |
| yesno/discardFor | 451 | 100% | 0 / 451 / 0 / 0 / 0 / 0 |
| mode/mode | 352 | 94% | 0 / 22 / 330 / 0 / 0 / 0 |
| gigValue/setGig | 320 | 13% | 0 / 2 / 35 / 33 / 78 / 172 |
| unit/adrenaline | 284 | 71% | 170 / 80 / 33 / 1 / 0 / 0 |
| unit/cantAttack | 281 | 59% | 96 / 120 / 64 / 1 / 0 / 0 |
| unit/weaken | 248 | 72% | 127 / 75 / 46 / 0 / 0 / 0 |
| unit/stealMod | 167 | 61% | 30 / 70 / 67 / 0 / 0 / 0 |
| unit/call | 103 | 100% | 0 / 44 / 59 / 0 / 0 / 0 |
| unit/sacrifice | 98 | 94% | 77 / 15 / 6 / 0 / 0 / 0 |
| card/discardForNothing | 46 | 0% | 0 / 15 / 27 / 4 / 0 / 0 |
| unit/equip | 21 | 76% | 1 / 0 / 14 / 6 / 0 / 0 |
| yesno/draw | 11 | 100% | 0 / 11 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 6 | 50% | 0 / 6 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 1596 attacks. Reacted to 792 (deck won 46% (42–50) n=598): stole 343, stoleNothing 121, attackerGone 2, targetGone 312, bothGone 14. Let 804 resolve (42% (37–46) n=395): stole 534, targetGone 241, bothGone 29. Choices: call 511, play 137, endReact 848, block 208.

## Showdown week Dec 3 #28: V / Jackie / Padre (RGG) — 968 games, 65% won, 44540 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| MaxTac AV | attacked | 1375 | 73% (69–77) n=494 | 1389 → 1248 | 10% | 0 / 663 / 712 | 83% (79–87) n=331 | 76% (69–82) n=152 | 65% (59–70) n=258 |
| Jackie Welles: Mama's Favorite | attacked | 1196 | 61% (57–65) n=605 | 1309 → 1196 | 9% | 0 / 417 / 779 | 75% (71–79) n=376 | 71% (62–78) n=136 | 45% (39–50) n=289 |
| MaxTac Squadron | attacked | 956 | 64% (60–69) n=490 | 1161 → 863 | 26% | 95 / 331 / 530 | 79% (74–83) n=270 | 68% (60–74) n=173 | 49% (42–56) n=213 |
| Padre: Man of the Cross | ability | 890 | 53% (49–57) n=569 | 2734 → 890 | 67% | 8 / 115 / 767 | 72% (68–77) n=372 | 29% (22–37) n=129 | 18% (13–24) n=203 |
| Pepe Najarro: Working Doubles | attacked | 885 | 69% (65–74) n=403 | 1005 → 852 | 15% | 120 / 325 / 440 | 83% (77–87) n=229 | 72% (65–79) n=156 | 57% (50–64) n=181 |
| MaxTac Squadron | played | 883 | 63% (59–66) n=663 | 2003 → 837 | 58% | 315 / 248 / 320 | 72% (67–76) n=357 | 59% (52–64) n=251 | 45% (37–53) n=134 |
| Sandevistan | sold | 877 | 63% (59–67) n=642 | 1099 → 877 | 20% | 521 / 189 / 167 | 70% (65–74) n=339 | 62% (55–67) n=260 | 42% (34–51) n=135 |
| V: Streetkid | attacked | 864 | 58% (54–62) n=528 | 1020 → 864 | 15% | 85 / 221 / 558 | 76% (71–81) n=317 | 59% (50–68) n=103 | 38% (31–44) n=224 |
| Memory Relapse | sold | 859 | 63% (60–67) n=652 | 2400 → 859 | 64% | 142 / 365 / 352 | 71% (66–75) n=339 | 68% (60–75) n=137 | 49% (43–55) n=268 |
| Peace Offering | sold | 845 | 61% (58–65) n=644 | 1698 → 845 | 50% | 344 / 301 / 200 | 67% (62–72) n=347 | 62% (55–68) n=206 | 49% (42–56) n=192 |
| Industrial Assembly | sold | 832 | 64% (60–68) n=633 | 1687 → 832 | 51% | 272 / 333 / 227 | 69% (64–74) n=307 | 67% (60–73) n=216 | 46% (39–53) n=202 |
| Meredith Stout: Stone Cold Corpo | played | 811 | 62% (58–66) n=611 | 2569 → 791 | 69% | 180 / 205 / 426 | 72% (66–76) n=299 | 60% (53–66) n=197 | 44% (37–51) n=202 |
| MaxTac AV | played | 810 | 67% (63–70) n=610 | 1371 → 810 | 41% | 379 / 218 / 213 | 76% (71–81) n=329 | 65% (59–71) n=216 | 42% (35–50) n=172 |
| V: Streetkid | called | 741 | 65% (61–68) n=741 | 741 → 741 | 0% | 287 / 266 / 188 | 69% (65–73) n=485 | 59% (51–67) n=132 | 53% (44–62) n=124 |
| Padre: Man of the Cross | called | 679 | 65% (61–69) n=679 | 679 → 679 | 0% | 261 / 260 / 158 | 72% (67–76) n=419 | 62% (53–69) n=143 | 45% (37–54) n=117 |

(31 more card uses in the JSON report.)

Legal but never taken: Jackie Welles: Mama's Favorite (Legend play, legal in 1279 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23858 | 6% | 0 / 2157 / 6232 / 8798 / 6498 / 173 |
| gig/steal | 4753 | 35% | 375 / 870 / 2243 / 1254 / 11 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2797 | 61% | 0 / 1782 / 1007 / 8 / 0 / 0 |
| gigValue/setGig | 1024 | 8% | 0 / 3 / 8 / 70 / 247 / 696 |
| unit/ready | 998 | 57% | 360 / 453 / 185 / 0 / 0 / 0 |
| mulligan | 968 | 17% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/equip | 913 | 77% | 229 / 260 / 396 / 28 / 0 / 0 |
| mode/mode | 871 | 61% | 0 / 871 / 0 / 0 / 0 / 0 |
| gig/swapGive | 808 | 35% | 0 / 25 / 628 / 155 / 0 / 0 |
| unit/defeat | 704 | 60% | 234 / 226 / 240 / 4 / 0 / 0 |
| card/search | 684 | 83% | 372 / 177 / 99 / 35 / 1 / 0 |
| gig/swapTake | 656 | 51% | 139 / 193 / 214 / 109 / 1 / 0 |
| unit/spend | 643 | 75% | 347 / 195 / 101 / 0 / 0 / 0 |
| yesno/replaceDefeat | 476 | 13% | 0 / 476 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 258 | 14% | 0 / 24 / 90 / 12 / 43 / 89 |
| card/discard | 134 | 47% | 37 / 28 / 62 / 7 / 0 / 0 |
| unit/sacrifice | 96 | 81% | 61 / 24 / 10 / 1 / 0 / 0 |
| yesno/draw | 12 | 100% | 0 / 12 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 10 | 20% | 0 / 10 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 5 | 20% | 0 / 5 / 0 / 0 / 0 / 0 |

Reaction windows: 2473 attacks. Reacted to 940 (deck won 59% (55–63) n=654): fizzled 20, stole 327, stoleNothing 2, attackerGone 24, targetGone 523, bothGone 42, noneGone 2. Let 1533 resolve (64% (60–67) n=620): stole 1073, stoleNothing 19, attackerGone 21, targetGone 343, bothGone 75, noneGone 2. Choices: call 547, endReact 1699, block 528, ability 23.

## Showdown week Dec 3 #29: V / Jackie / Padre (RGG) — 968 games, 62% won, 43730 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| MaxTac AV | attacked | 1406 | 65% (61–69) n=523 | 1388 → 1274 | 8% | 0 / 650 / 756 | 77% (72–81) n=331 | 67% (59–73) n=165 | 59% (53–65) n=276 |
| Jackie Welles: Mama's Favorite | attacked | 1107 | 57% (53–61) n=629 | 1214 → 1107 | 9% | 0 / 388 / 719 | 73% (68–77) n=373 | 60% (51–68) n=121 | 40% (34–46) n=269 |
| Padre: Man of the Cross | ability | 917 | 50% (46–54) n=583 | 2619 → 917 | 65% | 13 / 102 / 802 | 70% (65–74) n=374 | 27% (20–35) n=140 | 17% (13–23) n=218 |
| Pepe Najarro: Working Doubles | attacked | 889 | 69% (64–74) n=382 | 993 → 858 | 14% | 118 / 356 / 415 | 77% (71–82) n=222 | 70% (62–76) n=161 | 66% (59–73) n=182 |
| Memory Relapse | sold | 882 | 60% (56–64) n=648 | 2405 → 882 | 63% | 129 / 352 / 401 | 72% (67–77) n=330 | 58% (50–65) n=152 | 44% (38–50) n=275 |
| MaxTac AV | played | 876 | 60% (56–64) n=655 | 1399 → 876 | 37% | 387 / 253 / 236 | 72% (67–77) n=351 | 52% (45–58) n=230 | 42% (35–49) n=191 |
| Sandevistan | sold | 861 | 60% (56–64) n=652 | 1218 → 861 | 29% | 472 / 212 / 177 | 68% (63–73) n=346 | 50% (44–57) n=242 | 50% (43–58) n=157 |
| V: Streetkid | attacked | 853 | 55% (51–60) n=519 | 984 → 853 | 13% | 70 / 209 / 574 | 72% (67–77) n=311 | 57% (48–66) n=108 | 35% (29–41) n=207 |
| Meredith Stout: Stone Cold Corpo | played | 766 | 60% (56–64) n=590 | 2346 → 738 | 69% | 191 / 213 / 362 | 74% (68–79) n=283 | 58% (51–65) n=189 | 39% (33–46) n=193 |
| Johnny Silverhand: Never Stop Fighting | attacked | 757 | 78% (73–83) n=295 | 526 → 490 | 7% | 0 / 138 / 619 | 91% (86–94) n=193 | 84% (74–90) n=80 | 61% (52–69) n=117 |
| V: Streetkid | called | 727 | 61% (57–64) n=727 | 727 → 727 | 0% | 257 / 270 / 200 | 68% (63–72) n=459 | 48% (40–56) n=148 | 48% (40–57) n=120 |
| Jackie Welles: Mama's Favorite | called | 716 | 61% (58–65) n=716 | 716 → 716 | 0% | 256 / 294 / 166 | 67% (62–71) n=431 | 57% (49–64) n=168 | 47% (38–56) n=117 |
| Jackie Welles: Mama's Favorite | Go Solo (self-paid 647) | 647 | 57% (53–61) n=647 | 1266 → 647 | 49% | 0 / 319 / 328 | 66% (61–71) n=303 | 63% (53–72) n=89 | 44% (38–50) n=255 |
| Padre: Man of the Cross | called | 647 | 63% (59–67) n=647 | 647 → 647 | 0% | 254 / 230 / 163 | 71% (66–75) n=395 | 58% (49–66) n=133 | 42% (34–51) n=119 |
| Corpo Security | played | 645 | 62% (58–66) n=548 | 1300 → 634 | 51% | 283 / 167 / 195 | 72% (67–77) n=356 | 47% (38–55) n=128 | 43% (34–52) n=103 |

(40 more card uses in the JSON report.)

Legal but never taken: Jackie Welles: Mama's Favorite (Legend play, legal in 1267 turns), V: Streetkid (Legend play, legal in 1674 turns), Synapse Burnout (played, legal in 453 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23554 | 6% | 0 / 2204 / 6285 / 8971 / 5981 / 113 |
| gig/steal | 4673 | 35% | 370 / 892 / 2236 / 1162 / 13 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2979 | 63% | 0 / 1836 / 1123 / 20 / 0 / 0 |
| gigValue/setGig | 1038 | 7% | 1 / 4 / 17 / 52 / 232 / 732 |
| mulligan | 968 | 18% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/equip | 887 | 79% | 224 / 276 / 362 / 25 / 0 / 0 |
| gig/swapGive | 871 | 31% | 0 / 27 / 656 / 187 / 1 / 0 |
| mode/mode | 854 | 63% | 0 / 854 / 0 / 0 / 0 / 0 |
| gig/swapTake | 726 | 49% | 144 / 204 / 255 / 118 / 5 / 0 |
| unit/spend | 665 | 74% | 335 / 222 / 108 / 0 / 0 / 0 |
| unit/ready | 645 | 59% | 198 / 340 / 107 / 0 / 0 / 0 |
| unit/defeat | 564 | 63% | 208 / 177 / 177 / 2 / 0 / 0 |
| card/search | 527 | 84% | 338 / 116 / 49 / 24 / 0 / 0 |
| yesno/replaceDefeat | 479 | 13% | 0 / 479 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 160 | 7% | 0 / 3 / 37 / 9 / 54 / 57 |
| card/discard | 123 | 51% | 29 / 28 / 65 / 1 / 0 / 0 |
| unit/sacrifice | 108 | 79% | 64 / 25 / 19 / 0 / 0 / 0 |
| unit/pump | 18 | 72% | 3 / 8 / 7 / 0 / 0 / 0 |
| yesno/draw | 8 | 100% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 71% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 4 | 25% | 0 / 4 / 0 / 0 / 0 / 0 |

Reaction windows: 2586 attacks. Reacted to 919 (deck won 54% (50–58) n=632): fizzled 15, stole 270, attackerGone 31, targetGone 543, bothGone 60. Let 1667 resolve (61% (57–64) n=655): stole 1170, stoleNothing 9, attackerGone 10, targetGone 386, bothGone 89, noneGone 3. Choices: block 559, call 511, endReact 1875, play 18, ability 16.

## Showdown week Dec 3 #3: Alt / Jackie / Hanako (BBG) — 968 games, 50% won, 47595 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1580 | 56% (52–59) n=653 | 1587 → 1390 | 12% | 165 / 681 / 734 | 73% (69–77) n=381 | 56% (49–62) n=241 | 44% (39–50) n=317 |
| Jacked-In Voodoo Boy | attacked | 1272 | 56% (52–59) n=598 | 1253 → 1108 | 12% | 168 / 486 / 618 | 68% (63–72) n=405 | 52% (45–60) n=167 | 35% (29–42) n=227 |
| Pepe Najarro: Working Doubles | played | 1235 | 52% (49–56) n=798 | 1679 → 1208 | 28% | 480 / 388 / 367 | 65% (61–70) n=471 | 43% (38–48) n=337 | 30% (24–37) n=166 |
| Jacked-In Voodoo Boy | played | 1215 | 52% (48–55) n=792 | 1637 → 1131 | 31% | 502 / 342 / 371 | 64% (60–68) n=499 | 41% (35–47) n=254 | 27% (21–34) n=177 |
| Alt Cunningham: Soulkiller Architect | ability | 1215 | 43% (39–47) n=731 | 3067 → 1190 | 61% | 13 / 295 / 907 | 63% (58–67) n=444 | 30% (23–39) n=132 | 13% (10–17) n=360 |
| Hanako Arasaka: Daughter of the Emperor | ability | 989 | 38% (35–42) n=612 | 3046 → 989 | 68% | 27 / 279 / 683 | 58% (52–63) n=342 | 23% (17–32) n=111 | 11% (8–15) n=319 |
| Peace Offering | sold | 818 | 48% (44–52) n=623 | 1513 → 818 | 46% | 409 / 182 / 227 | 63% (57–68) n=315 | 40% (35–47) n=247 | 24% (18–32) n=149 |
| Les Élémens | played | 792 | 52% (48–56) n=609 | 1607 → 787 | 51% | 235 / 311 / 246 | 64% (59–69) n=324 | 46% (39–53) n=190 | 33% (26–41) n=169 |
| Trust No One | sold | 764 | 48% (44–52) n=591 | 1437 → 764 | 47% | 323 / 204 / 237 | 64% (58–70) n=268 | 44% (38–51) n=241 | 26% (20–33) n=164 |
| Hanako Arasaka: Daughter of the Emperor | called | 748 | 51% (47–55) n=748 | 748 → 748 | 0% | 278 / 370 / 100 | 59% (55–63) n=514 | 35% (28–43) n=163 | 31% (21–42) n=71 |
| Riot Shield | sold | 739 | 48% (44–52) n=603 | 839 → 739 | 12% | 342 / 133 / 264 | 61% (56–66) n=321 | 43% (37–50) n=207 | 26% (19–33) n=145 |
| Alt Cunningham: Soulkiller Architect | called | 735 | 51% (47–55) n=735 | 735 → 735 | 0% | 272 / 356 / 107 | 59% (55–63) n=493 | 38% (30–45) n=152 | 30% (22–40) n=90 |
| Nocturne OP55 N1 | sold | 722 | 48% (44–52) n=576 | 2035 → 722 | 65% | 223 / 278 / 221 | 60% (54–65) n=307 | 39% (32–47) n=154 | 30% (24–37) n=185 |
| Jackie Welles: Pour One Out For Me | called | 720 | 51% (48–55) n=720 | 720 → 720 | 0% | 271 / 353 / 96 | 60% (56–64) n=501 | 36% (29–44) n=148 | 23% (14–34) n=71 |
| Pyramid Song | sold | 534 | 46% (41–51) n=440 | 2279 → 534 | 77% | 59 / 247 / 228 | 57% (51–63) n=245 | 43% (32–53) n=80 | 28% (22–36) n=158 |

(38 more card uses in the JSON report.)

Legal but never taken: Pepe Najarro: Working Doubles (reaction, legal in 6 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23597 | 7% | 0 / 1837 / 5836 / 9940 / 5811 / 173 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3669 | 39% | 359 / 805 / 1653 / 846 / 6 / 0 |
| unit/bottomdeck | 1963 | 82% | 1355 / 358 / 245 / 5 / 0 / 0 |
| card/search | 1904 | 56% | 0 / 430 / 1474 / 0 / 0 / 0 |
| react | 1780 | 52% | 0 / 1143 / 632 / 5 / 0 / 0 |
| gigValue/adjust | 1779 | 23% | 0 / 43 / 419 / 714 / 496 / 107 |
| card/discard | 1140 | 46% | 102 / 355 / 582 / 100 / 1 / 0 |
| gig/swapGive | 989 | 34% | 28 / 80 / 540 / 340 / 1 / 0 |
| gig/swapTake | 989 | 33% | 51 / 109 / 445 / 378 / 6 / 0 |
| mulligan | 968 | 24% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/playFromTrash | 894 | 59% | 301 / 281 / 288 / 23 / 1 / 0 |
| unit/ready | 691 | 100% | 0 / 441 / 250 / 0 / 0 / 0 |
| mode/mode | 413 | 93% | 0 / 30 / 383 / 0 / 0 / 0 |
| gigValue/setGig | 397 | 9% | 0 / 3 / 29 / 42 / 86 / 237 |
| card/freePlay | 336 | 61% | 0 / 96 / 194 / 45 / 1 / 0 |
| unit/weaken | 327 | 71% | 133 / 117 / 76 / 1 / 0 / 0 |
| unit/mustAttack | 320 | 71% | 173 / 89 / 58 / 0 / 0 / 0 |
| yesno/discardFor | 320 | 99% | 0 / 320 / 0 / 0 / 0 / 0 |
| unit/spend | 310 | 57% | 106 / 121 / 83 / 0 / 0 / 0 |
| unit/adrenaline | 277 | 71% | 162 / 87 / 28 / 0 / 0 / 0 |
| unit/cantAttack | 252 | 66% | 105 / 90 / 57 / 0 / 0 / 0 |
| unit/stealMod | 117 | 70% | 25 / 44 / 47 / 1 / 0 / 0 |
| unit/sacrifice | 102 | 90% | 82 / 12 / 8 / 0 / 0 / 0 |
| unit/call | 94 | 100% | 0 / 43 / 51 / 0 / 0 / 0 |
| unit/equip | 46 | 70% | 1 / 3 / 32 / 10 / 0 / 0 |
| card/discardForNothing | 23 | 0% | 0 / 4 / 15 / 3 / 1 / 0 |
| mode/foolOnTheHill | 14 | 64% | 0 / 14 / 0 / 0 / 0 / 0 |
| yesno/draw | 11 | 100% | 0 / 11 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 1618 attacks. Reacted to 761 (deck won 42% (38–46) n=585): stole 329, stoleNothing 93, attackerGone 6, targetGone 318, bothGone 15. Let 857 resolve (48% (43–52) n=437): stole 593, stoleNothing 7, attackerGone 1, targetGone 221, bothGone 35. Choices: endReact 934, call 473, block 230, play 143.

## Showdown week Dec 3 #30: Royce / V / River (RRY) — 968 games, 47% won, 43889 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| V: Streetkid | attacked | 985 | 45% (42–49) n=638 | 1238 → 985 | 20% | 131 / 277 / 577 | 62% (57–67) n=356 | 50% (40–60) n=100 | 31% (26–36) n=285 |
| Rockn' Rockerboy | attacked | 965 | 58% (53–62) n=441 | 1036 → 920 | 11% | 0 / 439 / 526 | 75% (69–80) n=225 | 69% (60–77) n=114 | 50% (44–56) n=269 |
| Viktor Vektor: You Might Feel a Little Pinch | attacked | 948 | 50% (46–55) n=500 | 1377 → 872 | 37% | 70 / 309 / 569 | 73% (67–78) n=224 | 58% (50–66) n=140 | 41% (35–46) n=308 |
| Viktor Vektor: You Might Feel a Little Pinch | played | 932 | 47% (43–51) n=688 | 1819 → 896 | 51% | 341 / 309 / 282 | 57% (51–63) n=301 | 42% (37–48) n=272 | 39% (33–45) n=226 |
| Swordwise Huscle | attacked | 873 | 49% (45–54) n=479 | 1256 → 803 | 36% | 71 / 285 / 517 | 71% (64–77) n=195 | 56% (48–63) n=163 | 39% (33–45) n=286 |
| Detonate | sold | 847 | 48% (44–52) n=645 | 1370 → 847 | 38% | 383 / 247 / 217 | 51% (46–57) n=308 | 50% (44–56) n=228 | 36% (30–43) n=203 |
| Swordwise Huscle | played | 835 | 45% (41–49) n=615 | 2033 → 804 | 60% | 311 / 267 / 257 | 55% (49–61) n=278 | 41% (35–47) n=246 | 32% (25–38) n=193 |
| Kiroshi Optics | sold | 835 | 46% (42–50) n=627 | 1125 → 835 | 26% | 480 / 161 / 194 | 53% (48–59) n=314 | 45% (39–52) n=229 | 33% (27–41) n=180 |
| Meredith Stout: Stone Cold Corpo | played | 809 | 48% (44–52) n=625 | 2288 → 796 | 65% | 238 / 251 / 320 | 57% (51–63) n=259 | 48% (41–55) n=211 | 38% (32–44) n=247 |
| V: Streetkid | called | 739 | 45% (42–49) n=739 | 758 → 739 | 3% | 338 / 182 / 219 | 54% (50–59) n=462 | 37% (30–46) n=142 | 24% (17–32) n=135 |
| Royce: Psycho on the Edge | called | 725 | 46% (42–50) n=725 | 783 → 725 | 7% | 280 / 223 / 222 | 55% (50–60) n=449 | 37% (29–46) n=125 | 27% (21–35) n=151 |
| V: Streetkid | Go Solo (self-paid 715) | 715 | 44% (40–47) n=715 | 1492 → 715 | 52% | 151 / 177 / 387 | 56% (51–62) n=323 | 44% (34–54) n=94 | 30% (25–36) n=298 |
| Zetatech Faceplate | sold | 710 | 45% (41–49) n=553 | 1908 → 710 | 63% | 196 / 274 / 240 | 53% (47–59) n=254 | 42% (34–50) n=139 | 38% (32–44) n=231 |
| Carnage at the Colosseum | sold | 707 | 48% (44–52) n=553 | 2913 → 707 | 76% | 27 / 276 / 404 | 66% (59–72) n=200 | 51% (41–60) n=95 | 36% (31–42) n=313 |
| River Ward: Detective on the Hunt | called | 702 | 46% (43–50) n=702 | 776 → 702 | 10% | 315 / 177 / 210 | 55% (51–60) n=433 | 36% (28–44) n=142 | 27% (20–35) n=127 |

(32 more card uses in the JSON report.)

Legal but never taken: Royce: Psycho on the Edge (Legend play, legal in 1847 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 25062 | 10% | 0 / 2147 / 6248 / 9752 / 6658 / 257 |
| gig/steal | 5063 | 30% | 353 / 696 / 2216 / 1763 / 35 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3228 | 73% | 0 / 2024 / 1187 / 17 / 0 / 0 |
| unit/equip | 1623 | 78% | 533 / 462 / 569 / 59 / 0 / 0 |
| card/playFree | 1173 | 79% | 438 / 275 / 419 / 41 / 0 / 0 |
| mulligan | 968 | 20% | 0 / 968 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 860 | 12% | 0 / 13 / 112 / 71 / 447 / 217 |
| card/search | 631 | 75% | 365 / 156 / 69 / 36 / 5 / 0 |
| unit/defeat | 588 | 75% | 285 / 186 / 114 / 3 / 0 / 0 |
| card/trash | 414 | 53% | 0 / 414 / 0 / 0 / 0 / 0 |
| card/look | 188 | 100% | 107 / 55 / 26 / 0 / 0 / 0 |
| unit/sacrifice | 89 | 85% | 55 / 17 / 17 / 0 / 0 / 0 |
| card/discard | 77 | 60% | 24 / 17 / 32 / 4 / 0 / 0 |
| card/defeat | 38 | 89% | 31 / 7 / 0 / 0 / 0 / 0 |
| yesno/draw | 8 | 100% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 20% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2959 attacks. Reacted to 786 (deck won 43% (39–47) n=585): stole 358, stoleNothing 1, attackerGone 34, targetGone 348, bothGone 44, noneGone 1. Let 2173 resolve (48% (44–51) n=730): stole 1435, stoleNothing 23, attackerGone 15, targetGone 655, bothGone 45. Choices: endReact 2358, block 319, call 449, ability 90, play 12.

## Showdown week Dec 3 #31: Smasher / River / Viktor (RYY) — 968 games, 54% won, 46026 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Johnny Silverhand: Never Stop Fighting | attacked | 1146 | 65% (61–69) n=477 | 869 → 799 | 8% | 0 / 219 / 927 | 84% (80–88) n=282 | 72% (62–80) n=99 | 48% (41–54) n=233 |
| Rockn' Rockerboy | attacked | 1053 | 65% (61–70) n=414 | 1087 → 1012 | 7% | 0 / 483 / 570 | 83% (78–87) n=247 | 72% (63–79) n=123 | 57% (51–63) n=248 |
| Mandibular Upgrade | sold | 1046 | 52% (49–56) n=722 | 1218 → 1046 | 14% | 542 / 236 / 268 | 65% (60–69) n=360 | 45% (39–50) n=280 | 35% (29–41) n=214 |
| Meredith Stout: Stone Cold Corpo | played | 995 | 53% (49–56) n=695 | 1878 → 972 | 48% | 299 / 378 / 318 | 65% (60–70) n=361 | 41% (35–48) n=241 | 37% (32–44) n=235 |
| Johnny Silverhand: Never Stop Fighting | played | 842 | 56% (52–60) n=653 | 1660 → 842 | 49% | 0 / 479 / 363 | 70% (64–74) n=326 | 53% (44–62) n=109 | 40% (35–46) n=300 |
| Zetatech Faceplate | sold | 836 | 53% (49–57) n=608 | 2608 → 836 | 68% | 91 / 358 / 387 | 65% (59–70) n=300 | 45% (37–54) n=126 | 41% (35–47) n=278 |
| Secondhand Bombus | played | 834 | 52% (49–56) n=625 | 2394 → 802 | 66% | 140 / 363 / 331 | 64% (59–69) n=375 | 33% (26–41) n=144 | 36% (29–43) n=172 |
| Safety Override | sold | 817 | 53% (49–57) n=613 | 1790 → 817 | 54% | 306 / 307 / 204 | 65% (59–70) n=286 | 43% (36–50) n=204 | 42% (36–49) n=224 |
| Meredith Stout: Stone Cold Corpo | attacked | 797 | 53% (48–58) n=407 | 1200 → 754 | 37% | 76 / 272 / 449 | 72% (66–77) n=236 | 49% (40–57) n=140 | 35% (29–43) n=186 |
| Dexter DeShawn: One Last Chance | attacked | 772 | 55% (50–60) n=394 | 1005 → 751 | 25% | 101 / 335 / 336 | 72% (66–78) n=225 | 55% (47–63) n=139 | 42% (35–49) n=179 |
| Adam Smasher: Ender of Legends | called | 751 | 53% (49–56) n=751 | 792 → 751 | 5% | 288 / 247 / 216 | 64% (59–68) n=464 | 39% (31–47) n=145 | 32% (25–40) n=142 |
| River Ward: Detective on the Hunt | called | 724 | 53% (49–57) n=724 | 761 → 724 | 5% | 258 / 299 / 167 | 64% (60–69) n=442 | 35% (28–43) n=145 | 35% (28–43) n=137 |
| Adam Smasher: Ender of Legends | attacked | 717 | 49% (45–53) n=544 | 767 → 717 | 7% | 0 / 1 / 716 | 85% (80–89) n=237 | 63% (53–72) n=100 | 16% (13–21) n=280 |
| Viktor Vektor: Sit Down and Relax | called | 710 | 55% (52–59) n=710 | 715 → 710 | 1% | 283 / 275 / 152 | 66% (61–70) n=456 | 40% (32–48) n=141 | 35% (26–44) n=113 |
| Dexter DeShawn: One Last Chance | played | 656 | 53% (49–58) n=541 | 957 → 651 | 32% | 312 / 210 / 134 | 63% (56–68) n=256 | 46% (39–52) n=217 | 46% (37–55) n=122 |

(37 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24036 | 10% | 0 / 1695 / 6458 / 10815 / 4992 / 76 |
| gig/steal | 4553 | 36% | 429 / 833 / 2026 / 1256 / 9 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3788 | 62% | 0 / 2053 / 1692 / 43 / 0 / 0 |
| unit/equip | 2623 | 77% | 361 / 553 / 1492 / 217 / 0 / 0 |
| gigValue/adjust | 1974 | 20% | 0 / 0 / 191 / 404 / 1064 / 315 |
| card/search | 1856 | 68% | 0 / 654 / 1170 / 30 / 2 / 0 |
| mulligan | 968 | 17% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 681 | 51% | 158 / 117 / 375 / 31 / 0 / 0 |
| card/playFree | 537 | 93% | 317 / 164 / 55 / 1 / 0 / 0 |
| card/trash | 495 | 50% | 0 / 495 / 0 / 0 / 0 / 0 |
| unit/spend | 209 | 76% | 127 / 59 / 23 / 0 / 0 / 0 |
| card/look | 125 | 100% | 73 / 39 / 13 / 0 / 0 / 0 |
| unit/protect | 113 | 50% | 25 / 63 / 25 / 0 / 0 / 0 |
| unit/sacrifice | 113 | 83% | 76 / 24 / 13 / 0 / 0 / 0 |
| card/discard | 67 | 57% | 11 / 20 / 34 / 2 / 0 / 0 |
| yesno/draw | 11 | 100% | 0 / 11 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 3 | 33% | 0 / 3 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 3175 attacks. Reacted to 1134 (deck won 46% (42–49) n=696): stole 357, stoleNothing 1, attackerGone 51, targetGone 582, bothGone 141, noneGone 2. Let 2041 resolve (50% (46–53) n=744): stole 1529, stoleNothing 18, attackerGone 8, targetGone 387, bothGone 99. Choices: endReact 2360, block 664, call 469, ability 181, play 114.

## Showdown week Dec 3 #32: Smasher / Reyes / River (RYY) — 968 games, 50% won, 42478 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Johnny Silverhand: Never Stop Fighting | attacked | 1110 | 64% (59–69) n=415 | 826 → 746 | 10% | 0 / 238 / 872 | 85% (80–89) n=246 | 80% (71–87) n=101 | 45% (38–52) n=211 |
| Meredith Stout: Stone Cold Corpo | played | 1056 | 49% (46–53) n=724 | 1885 → 1036 | 45% | 356 / 365 / 335 | 62% (57–67) n=351 | 42% (36–47) n=284 | 37% (31–43) n=240 |
| Rockn' Rockerboy | attacked | 982 | 55% (51–60) n=413 | 1027 → 928 | 10% | 0 / 471 / 511 | 71% (65–76) n=223 | 59% (49–68) n=95 | 49% (43–55) n=245 |
| Muamar Reyes: El Capitán | ability | 972 | 43% (40–47) n=608 | 2926 → 972 | 67% | 70 / 165 / 737 | 66% (61–71) n=366 | 23% (16–31) n=120 | 13% (9–17) n=282 |
| Meredith Stout: Stone Cold Corpo | attacked | 877 | 54% (49–59) n=461 | 1374 → 827 | 40% | 108 / 282 / 487 | 70% (65–76) n=274 | 45% (38–53) n=164 | 34% (28–42) n=175 |
| Secondhand Bombus | played | 794 | 44% (41–48) n=596 | 2794 → 758 | 73% | 62 / 394 / 338 | 56% (50–61) n=356 | 38% (29–48) n=100 | 25% (20–32) n=201 |
| Johnny Silverhand: Never Stop Fighting | played | 778 | 52% (48–56) n=610 | 1534 → 778 | 49% | 0 / 445 / 333 | 70% (64–75) n=293 | 52% (43–61) n=109 | 34% (29–40) n=274 |
| Zetatech Faceplate | sold | 772 | 52% (48–56) n=596 | 1899 → 772 | 59% | 170 / 345 / 257 | 65% (60–71) n=284 | 45% (38–53) n=166 | 41% (35–47) n=227 |
| Adam Smasher: Ender of Legends | called | 759 | 51% (48–55) n=759 | 759 → 759 | 0% | 331 / 264 / 164 | 62% (58–66) n=503 | 29% (22–37) n=131 | 31% (24–40) n=125 |
| River Ward: Detective on the Hunt | called | 754 | 49% (46–53) n=754 | 754 → 754 | 0% | 349 / 235 / 170 | 60% (56–64) n=508 | 29% (22–37) n=134 | 24% (17–33) n=112 |
| Muamar Reyes: El Capitán | called | 736 | 50% (46–53) n=736 | 736 → 736 | 0% | 326 / 256 / 154 | 61% (56–65) n=457 | 37% (30–45) n=154 | 25% (18–33) n=125 |
| River Ward: Detective on the Hunt | ability | 698 | 46% (42–51) n=494 | 2937 → 698 | 76% | 32 / 191 / 475 | 65% (60–71) n=292 | 27% (18–37) n=79 | 23% (18–29) n=215 |
| Mantis Blades | sold | 668 | 52% (48–56) n=541 | 1143 → 668 | 42% | 381 / 133 / 154 | 64% (58–69) n=279 | 42% (35–50) n=182 | 35% (27–43) n=127 |
| Bootleg Black Sapphire Show | sold | 641 | 50% (45–54) n=519 | 2247 → 641 | 71% | 100 / 275 / 266 | 59% (53–65) n=272 | 44% (34–54) n=94 | 40% (33–47) n=204 |
| Augmented Negotiators | played | 633 | 48% (44–52) n=553 | 1514 → 617 | 59% | 147 / 262 / 224 | 67% (61–73) n=269 | 36% (29–43) n=166 | 27% (21–35) n=154 |

(35 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23209 | 10% | 0 / 1804 / 6110 / 10423 / 4809 / 63 |
| react | 4042 | 65% | 0 / 2064 / 1917 / 61 / 0 / 0 |
| gig/steal | 3963 | 37% | 279 / 738 / 1865 / 1067 / 14 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 2015 | 22% | 0 / 1 / 133 / 282 / 1244 / 355 |
| unit/equip | 1286 | 85% | 232 / 346 / 666 / 42 / 0 / 0 |
| mulligan | 968 | 20% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/muamarCall | 876 | 62% | 0 / 876 / 0 / 0 / 0 / 0 |
| unit/defeat | 659 | 61% | 234 / 148 / 258 / 19 / 0 / 0 |
| unit/protect | 562 | 48% | 159 / 224 / 178 / 1 / 0 / 0 |
| card/playFree | 328 | 93% | 253 / 67 / 8 / 0 / 0 / 0 |
| card/trash | 324 | 49% | 0 / 324 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 258 | 56% | 110 / 97 / 51 / 0 / 0 / 0 |
| card/discard | 51 | 67% | 16 / 17 / 16 / 2 / 0 / 0 |
| card/search | 40 | 55% | 0 / 19 / 16 / 4 / 1 / 0 |
| yesno/draw | 10 | 100% | 0 / 10 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 25% | 0 / 8 / 0 / 0 / 0 / 0 |
| card/defeat | 4 | 100% | 3 / 1 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 33% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 3310 attacks. Reacted to 1077 (deck won 45% (41–49) n=670): stole 226, stoleNothing 1, attackerGone 42, targetGone 657, bothGone 81, noneGone 70. Let 2233 resolve (46% (42–49) n=771): stole 1704, stoleNothing 18, attackerGone 11, targetGone 413, bothGone 85, noneGone 2. Choices: endReact 2642, call 404, block 861, play 54, ability 81.

## Showdown week Dec 3 #4: Smasher / V / Saburo (RRG) — 968 games, 67% won, 41933 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1236 | 68% (64–72) n=560 | 1505 → 1136 | 25% | 144 / 430 / 662 | 87% (82–90) n=295 | 70% (64–76) n=193 | 59% (54–64) n=333 |
| Animals Wrecker | attacked | 1151 | 77% (73–80) n=523 | 1122 → 1060 | 6% | 0 / 328 / 823 | 92% (88–95) n=273 | 90% (83–94) n=124 | 71% (66–75) n=348 |
| Peace Offering | sold | 875 | 65% (61–69) n=644 | 1650 → 875 | 47% | 373 / 302 / 200 | 70% (64–74) n=309 | 64% (57–70) n=222 | 59% (52–65) n=237 |
| Yorinobu Arasaka: Steel Dragon | played | 855 | 71% (67–74) n=651 | 1073 → 855 | 20% | 0 / 348 / 507 | 89% (84–92) n=223 | 73% (64–81) n=112 | 62% (58–67) n=399 |
| 6th Street Recruits | attacked | 822 | 68% (64–73) n=407 | 1042 → 782 | 25% | 90 / 288 / 444 | 88% (83–92) n=199 | 70% (61–77) n=129 | 60% (53–66) n=232 |
| Yorinobu Arasaka: Steel Dragon | attacked | 820 | 79% (75–83) n=487 | 821 → 758 | 8% | 0 / 0 / 820 | 97% (94–98) n=257 | 92% (85–96) n=97 | 68% (63–74) n=282 |
| Animals Wrecker | played | 817 | 71% (67–74) n=646 | 1164 → 817 | 30% | 0 / 583 / 234 | 82% (77–86) n=268 | 74% (66–80) n=144 | 62% (56–67) n=315 |
| Pepe Najarro: Working Doubles | played | 806 | 65% (62–69) n=623 | 1846 → 797 | 57% | 404 / 194 / 208 | 70% (65–76) n=260 | 64% (58–69) n=284 | 51% (43–59) n=161 |
| Memory Relapse | sold | 783 | 68% (64–72) n=592 | 2252 → 783 | 65% | 116 / 341 / 326 | 76% (70–81) n=236 | 74% (66–80) n=144 | 60% (54–65) n=296 |
| Industrial Assembly | sold | 757 | 65% (61–69) n=592 | 1480 → 757 | 49% | 234 / 305 / 218 | 73% (67–79) n=224 | 71% (64–76) n=204 | 53% (47–59) n=255 |
| MaxTac AV | attacked | 755 | 74% (69–78) n=336 | 844 → 723 | 14% | 0 / 383 / 372 | 85% (80–89) n=207 | 78% (68–85) n=86 | 66% (59–73) n=176 |
| V: Streetkid | attacked | 749 | 53% (48–57) n=468 | 870 → 749 | 14% | 107 / 204 / 438 | 67% (62–73) n=275 | 62% (51–72) n=82 | 37% (30–44) n=199 |
| Bonnie and Clyde | sold | 743 | 68% (65–72) n=584 | 2586 → 743 | 71% | 89 / 294 / 360 | 81% (76–86) n=230 | 66% (57–74) n=115 | 59% (53–64) n=307 |
| Mantis Blades | sold | 740 | 66% (62–70) n=600 | 999 → 740 | 26% | 487 / 103 / 150 | 70% (64–75) n=280 | 66% (60–71) n=258 | 57% (48–65) n=127 |
| V: Streetkid | called | 727 | 66% (62–69) n=727 | 727 → 727 | 0% | 315 / 218 / 194 | 72% (68–76) n=488 | 55% (45–64) n=104 | 52% (43–60) n=135 |

(29 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23269 | 8% | 0 / 2094 / 6191 / 9043 / 5727 / 214 |
| gig/steal | 6089 | 29% | 364 / 867 / 2772 / 2069 / 17 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2287 | 65% | 0 / 1550 / 734 / 3 / 0 / 0 |
| unit/defeat | 1001 | 63% | 313 / 308 / 366 / 14 / 0 / 0 |
| mulligan | 968 | 20% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 901 | 63% | 292 / 310 / 244 / 54 / 1 / 0 |
| card/playFree | 813 | 64% | 0 / 216 / 553 / 44 / 0 / 0 |
| gigValue/adjust | 530 | 6% | 0 / 17 / 125 / 16 / 80 / 292 |
| gig/swapGive | 492 | 37% | 0 / 31 / 378 / 77 / 6 / 0 |
| unit/equip | 471 | 80% | 64 / 128 / 243 / 36 / 0 / 0 |
| gig/swapTake | 396 | 54% | 97 / 121 / 119 / 57 / 2 / 0 |
| unit/ready | 242 | 95% | 0 / 212 / 30 / 0 / 0 / 0 |
| unit/spend | 207 | 66% | 84 / 67 / 56 / 0 / 0 / 0 |
| gigValue/setGig | 156 | 10% | 0 / 0 / 4 / 16 / 32 / 104 |
| unit/sacrifice | 106 | 88% | 72 / 19 / 13 / 2 / 0 / 0 |
| card/discard | 76 | 61% | 21 / 17 / 36 / 2 / 0 / 0 |
| unit/pump | 33 | 64% | 9 / 14 / 10 / 0 / 0 / 0 |
| yesno/draw | 14 | 100% | 0 / 14 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 60% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 5 | 0% | 0 / 5 / 0 / 0 / 0 / 0 |

Reaction windows: 2139 attacks. Reacted to 734 (deck won 62% (58–66) n=535): stole 351, attackerGone 35, targetGone 308, bothGone 40. Let 1405 resolve (69% (65–72) n=579): stole 961, stoleNothing 15, attackerGone 14, targetGone 352, bothGone 63. Choices: endReact 1487, call 480, block 288, play 32.

## Showdown week Dec 3 #5: Smasher / River / Viktor (RYY) — 968 games, 52% won, 42617 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Johnny Silverhand: Never Stop Fighting | attacked | 1349 | 66% (62–71) n=477 | 969 → 893 | 8% | 0 / 314 / 1035 | 87% (82–90) n=280 | 79% (70–85) n=108 | 54% (48–60) n=274 |
| Mandibular Upgrade | sold | 1050 | 51% (47–55) n=736 | 1169 → 1050 | 10% | 532 / 242 / 276 | 66% (61–70) n=386 | 40% (34–46) n=267 | 35% (29–42) n=216 |
| Meredith Stout: Stone Cold Corpo | played | 962 | 52% (48–55) n=686 | 1676 → 942 | 44% | 369 / 322 / 271 | 65% (60–70) n=361 | 42% (36–48) n=268 | 36% (29–43) n=179 |
| Zetatech Faceplate | sold | 917 | 54% (50–57) n=682 | 2529 → 917 | 64% | 177 / 367 / 373 | 69% (64–74) n=340 | 38% (31–46) n=168 | 42% (36–48) n=278 |
| Meredith Stout: Stone Cold Corpo | attacked | 853 | 54% (50–59) n=416 | 1242 → 808 | 35% | 103 / 309 / 441 | 70% (64–75) n=257 | 48% (41–56) n=157 | 43% (36–51) n=153 |
| Johnny Silverhand: Never Stop Fighting | played | 815 | 56% (52–60) n=629 | 1455 → 815 | 44% | 0 / 508 / 307 | 70% (65–75) n=329 | 42% (33–52) n=97 | 43% (38–49) n=281 |
| Adam Smasher: Ender of Legends | called | 786 | 51% (47–54) n=786 | 786 → 786 | 0% | 346 / 208 / 232 | 63% (59–67) n=504 | 34% (26–41) n=149 | 23% (16–30) n=133 |
| Adam Smasher: Ender of Legends | attacked | 756 | 50% (46–54) n=585 | 816 → 756 | 7% | 0 / 0 / 756 | 89% (84–92) n=237 | 67% (57–75) n=100 | 20% (16–24) n=327 |
| Viktor Vektor: Sit Down and Relax | called | 756 | 53% (49–56) n=756 | 761 → 756 | 1% | 345 / 261 / 150 | 63% (59–68) n=487 | 37% (30–46) n=134 | 29% (22–37) n=135 |
| River Ward: Detective on the Hunt | called | 737 | 51% (47–55) n=737 | 742 → 737 | 1% | 334 / 257 / 146 | 64% (60–68) n=469 | 31% (25–39) n=156 | 24% (17–33) n=112 |
| Arasaka Emergency Radioport | sold | 708 | 51% (47–55) n=595 | 1320 → 708 | 46% | 240 / 244 / 224 | 65% (60–71) n=277 | 38% (31–45) n=178 | 39% (32–46) n=188 |
| Mantis Blades | sold | 706 | 49% (45–53) n=562 | 1289 → 706 | 45% | 346 / 179 / 181 | 64% (58–69) n=279 | 38% (32–45) n=200 | 35% (28–43) n=147 |
| River Ward: Detective on the Hunt | ability | 653 | 51% (46–55) n=480 | 2968 → 653 | 78% | 38 / 208 / 407 | 67% (61–72) n=270 | 31% (22–41) n=94 | 34% (28–41) n=189 |
| Satori: Sword of Saburo | sold | 627 | 49% (45–53) n=505 | 2188 → 627 | 71% | 160 / 278 / 189 | 63% (57–69) n=245 | 40% (32–49) n=128 | 37% (30–44) n=185 |
| Adam Smasher: Ender of Legends | Go Solo (self-paid 619) | 619 | 50% (46–54) n=619 | 648 → 619 | 4% | 0 / 0 / 619 | 87% (82–91) n=204 | 60% (47–71) n=60 | 27% (23–32) n=355 |

(33 more card uses in the JSON report.)

Legal but never taken: Sketchy Ripper (reaction, legal in 8 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23111 | 10% | 0 / 1857 / 6553 / 10185 / 4459 / 57 |
| gig/steal | 4113 | 39% | 349 / 694 / 1829 / 1225 / 16 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3408 | 64% | 0 / 1999 / 1398 / 11 / 0 / 0 |
| unit/equip | 2195 | 82% | 357 / 423 / 1300 / 115 / 0 / 0 |
| card/search | 1820 | 67% | 0 / 651 / 1147 / 22 / 0 / 0 |
| mulligan | 968 | 19% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 794 | 55% | 239 / 173 / 353 / 29 / 0 / 0 |
| gigValue/adjust | 522 | 15% | 0 / 0 / 1 / 54 / 322 / 145 |
| card/playFree | 519 | 91% | 296 / 166 / 57 / 0 / 0 / 0 |
| card/trash | 490 | 54% | 0 / 490 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 330 | 61% | 155 / 109 / 66 / 0 / 0 / 0 |
| unit/spend | 187 | 82% | 133 / 44 / 10 / 0 / 0 / 0 |
| card/defeatGear | 167 | 33% | 0 / 100 / 60 / 7 / 0 / 0 |
| card/discard | 56 | 46% | 13 / 13 / 29 / 1 / 0 / 0 |
| unit/call | 30 | 100% | 0 / 11 / 19 / 0 / 0 / 0 |
| yesno/draw | 15 | 100% | 0 / 15 / 0 / 0 / 0 / 0 |
| yesno/call | 10 | 100% | 0 / 10 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 7 | 71% | 0 / 7 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 0% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 2896 attacks. Reacted to 1009 (deck won 47% (43–51) n=648): stole 309, attackerGone 49, targetGone 613, bothGone 37, noneGone 1. Let 1887 resolve (48% (44–51) n=726): stole 1442, stoleNothing 17, attackerGone 12, targetGone 352, bothGone 64. Choices: call 411, block 669, endReact 2173, ability 155.

## Showdown week Dec 3 #6: V / Alt / Jackie (RBB) — 968 games, 54% won, 44347 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Psycho Squad | attacked | 1503 | 57% (53–60) n=629 | 1662 → 1385 | 17% | 154 / 632 / 717 | 72% (67–76) n=379 | 58% (52–65) n=228 | 45% (40–50) n=325 |
| V: Streetkid | attacked | 1121 | 51% (47–54) n=731 | 1370 → 1121 | 18% | 50 / 403 / 668 | 68% (63–72) n=453 | 51% (42–59) n=126 | 29% (24–34) n=273 |
| Alt Cunningham: Soulkiller Architect | ability | 1103 | 48% (45–52) n=691 | 2902 → 1103 | 62% | 13 / 191 / 899 | 64% (59–68) n=444 | 38% (30–47) n=136 | 14% (11–19) n=303 |
| Psycho Squad | played | 1091 | 55% (51–58) n=738 | 1650 → 1080 | 35% | 454 / 363 / 274 | 64% (59–68) n=447 | 48% (43–54) n=288 | 37% (30–45) n=157 |
| Jacked-In Voodoo Boy | played | 1048 | 55% (51–59) n=722 | 1689 → 981 | 42% | 461 / 300 / 287 | 67% (62–71) n=460 | 42% (36–48) n=231 | 31% (24–39) n=136 |
| Jacked-In Voodoo Boy | attacked | 983 | 56% (51–60) n=490 | 967 → 831 | 14% | 108 / 332 / 543 | 69% (64–74) n=333 | 53% (44–62) n=119 | 36% (29–42) n=197 |
| Meredith Stout: Stone Cold Corpo | played | 981 | 52% (48–56) n=700 | 2411 → 954 | 60% | 264 / 337 / 380 | 63% (58–68) n=357 | 49% (42–55) n=245 | 33% (27–39) n=214 |
| Chrome Reverie | sold | 851 | 51% (47–55) n=637 | 1451 → 851 | 41% | 366 / 262 / 223 | 62% (57–67) n=367 | 45% (38–52) n=197 | 32% (26–40) n=154 |
| V: Streetkid | Go Solo (self-paid 776) | 776 | 50% (46–53) n=776 | 1532 → 776 | 49% | 55 / 382 / 339 | 64% (60–69) n=420 | 40% (32–49) n=115 | 29% (24–36) n=241 |
| Trust No One | sold | 765 | 54% (50–58) n=610 | 1292 → 765 | 41% | 367 / 220 / 178 | 65% (59–70) n=301 | 48% (41–54) n=223 | 33% (26–41) n=150 |
| V: Streetkid | called | 760 | 56% (52–59) n=760 | 760 → 760 | 0% | 249 / 398 / 113 | 64% (60–68) n=506 | 39% (32–47) n=150 | 39% (31–49) n=104 |
| Nocturne OP55 N1 | sold | 740 | 53% (49–57) n=594 | 1680 → 740 | 56% | 252 / 280 / 208 | 65% (59–70) n=320 | 44% (37–51) n=180 | 32% (25–39) n=165 |
| Jackie Welles: Pour One Out For Me | called | 732 | 54% (50–57) n=732 | 732 → 732 | 0% | 201 / 401 / 130 | 62% (58–66) n=515 | 41% (33–49) n=132 | 21% (14–31) n=85 |
| Pyramid Song | sold | 718 | 52% (48–56) n=570 | 2174 → 718 | 67% | 122 / 283 / 313 | 64% (59–69) n=317 | 47% (39–56) n=127 | 34% (27–40) n=199 |
| Alt Cunningham: Soulkiller Architect | called | 712 | 54% (50–58) n=712 | 712 → 712 | 0% | 224 / 363 / 125 | 61% (56–65) n=514 | 41% (33–50) n=116 | 32% (23–42) n=82 |

(30 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23149 | 7% | 0 / 2012 / 6235 / 9344 / 5475 / 83 |
| gig/steal | 4313 | 36% | 393 / 938 / 1912 / 1060 / 10 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| card/search | 2339 | 57% | 323 / 578 / 1382 / 53 / 3 / 0 |
| react | 2292 | 64% | 0 / 1541 / 742 / 9 / 0 / 0 |
| gigValue/adjust | 1863 | 20% | 0 / 66 / 452 / 692 / 539 / 114 |
| unit/bottomdeck | 1496 | 81% | 1025 / 250 / 215 / 6 / 0 / 0 |
| card/discard | 1173 | 57% | 185 / 476 / 498 / 14 / 0 / 0 |
| mulligan | 968 | 19% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/playFromTrash | 672 | 61% | 264 / 187 / 205 / 16 / 0 / 0 |
| yesno/discardFor | 420 | 99% | 0 / 420 / 0 / 0 / 0 / 0 |
| card/freePlay | 415 | 65% | 0 / 104 / 270 / 41 / 0 / 0 |
| unit/equip | 335 | 86% | 43 / 104 / 161 / 27 / 0 / 0 |
| unit/weaken | 248 | 71% | 103 / 87 / 54 / 4 / 0 / 0 |
| mode/mode | 247 | 89% | 0 / 27 / 220 / 0 / 0 / 0 |
| unit/cantAttack | 208 | 63% | 74 / 63 / 70 / 1 / 0 / 0 |
| unit/defeat | 113 | 58% | 6 / 16 / 67 / 24 / 0 / 0 |
| unit/sacrifice | 105 | 91% | 80 / 17 / 8 / 0 / 0 / 0 |
| unit/call | 64 | 100% | 0 / 27 / 37 / 0 / 0 / 0 |
| card/defeat | 18 | 100% | 17 / 1 / 0 / 0 / 0 / 0 |
| yesno/draw | 15 | 100% | 0 / 15 / 0 / 0 / 0 / 0 |
| card/discardForNothing | 12 | 0% | 0 / 6 / 6 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 50% | 0 / 8 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2081 attacks. Reacted to 761 (deck won 47% (43–51) n=579): stole 332, attackerGone 25, targetGone 374, bothGone 30. Let 1320 resolve (51% (47–55) n=560): stole 865, stoleNothing 10, attackerGone 7, targetGone 385, bothGone 53. Choices: call 482, endReact 1456, block 344, play 10.

## Showdown week Dec 3 #7: Alt / Judy / Hanako (BBG) — 968 games, 52% won, 47904 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1592 | 56% (52–60) n=634 | 1610 → 1442 | 10% | 167 / 701 / 724 | 69% (65–74) n=418 | 54% (48–60) n=245 | 44% (39–50) n=296 |
| Jacked-In Voodoo Boy | attacked | 1359 | 57% (53–61) n=620 | 1348 → 1176 | 13% | 193 / 477 / 689 | 69% (64–73) n=439 | 53% (46–60) n=205 | 38% (32–45) n=218 |
| Jacked-In Voodoo Boy | played | 1255 | 53% (49–56) n=796 | 1721 → 1162 | 32% | 578 / 310 / 367 | 65% (61–69) n=489 | 39% (33–45) n=269 | 22% (16–28) n=179 |
| Alt Cunningham: Soulkiller Architect | ability | 1188 | 45% (42–49) n=732 | 2926 → 1157 | 60% | 12 / 239 / 937 | 66% (61–70) n=451 | 38% (30–46) n=149 | 12% (9–16) n=335 |
| Pepe Najarro: Working Doubles | played | 1187 | 53% (49–56) n=773 | 1618 → 1170 | 28% | 492 / 352 / 343 | 63% (58–67) n=469 | 48% (43–53) n=327 | 22% (16–29) n=159 |
| Judy Álvarez: Braindance Maestro | ability | 965 | 45% (41–49) n=638 | 2900 → 965 | 67% | 19 / 251 / 695 | 61% (56–65) n=431 | 25% (18–34) n=103 | 9% (6–13) n=234 |
| Hanako Arasaka: Daughter of the Emperor | ability | 889 | 38% (34–42) n=578 | 2891 → 889 | 69% | 21 / 217 / 651 | 55% (50–60) n=336 | 22% (16–30) n=126 | 11% (8–16) n=253 |
| Chrome Reverie | sold | 842 | 54% (51–58) n=639 | 1310 → 842 | 36% | 409 / 187 / 246 | 66% (61–71) n=369 | 49% (42–55) n=220 | 22% (16–30) n=139 |
| Trust No One | sold | 810 | 48% (44–52) n=594 | 1260 → 810 | 36% | 353 / 178 / 279 | 57% (51–62) n=294 | 47% (41–53) n=261 | 25% (19–33) n=146 |
| Nocturne OP55 N1 | sold | 790 | 48% (44–52) n=605 | 1736 → 790 | 54% | 289 / 278 / 223 | 59% (53–64) n=337 | 39% (32–47) n=176 | 32% (26–39) n=174 |
| Peace Offering | sold | 777 | 49% (45–53) n=595 | 1220 → 777 | 36% | 413 / 165 / 199 | 61% (55–66) n=319 | 42% (36–49) n=232 | 25% (19–33) n=130 |
| Hanako Arasaka: Daughter of the Emperor | called | 749 | 52% (49–56) n=749 | 749 → 749 | 0% | 263 / 360 / 126 | 60% (56–64) n=529 | 34% (27–42) n=152 | 29% (20–41) n=68 |
| Alt Cunningham: Soulkiller Architect | called | 745 | 52% (48–56) n=745 | 745 → 745 | 0% | 280 / 329 / 136 | 61% (57–65) n=518 | 35% (28–42) n=153 | 23% (15–34) n=74 |
| Judy Álvarez: Braindance Maestro | called | 745 | 51% (48–55) n=745 | 745 → 745 | 0% | 244 / 365 / 136 | 61% (56–65) n=517 | 33% (26–41) n=156 | 22% (14–33) n=72 |
| Mox Inciters | played | 720 | 49% (45–53) n=599 | 1565 → 702 | 55% | 130 / 287 / 303 | 63% (58–68) n=349 | 39% (31–47) n=150 | 24% (18–31) n=157 |

(29 more card uses in the JSON report.)

Legal but never taken: Take Control (played, legal in 703 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24355 | 6% | 0 / 1991 / 5937 / 10406 / 5887 / 134 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3515 | 41% | 386 / 836 / 1636 / 649 / 8 / 0 |
| react | 1884 | 55% | 0 / 1250 / 626 / 8 / 0 / 0 |
| unit/pump | 1822 | 70% | 676 / 633 / 511 / 2 / 0 / 0 |
| unit/bottomdeck | 1556 | 88% | 1262 / 222 / 71 / 1 / 0 / 0 |
| card/search | 1419 | 54% | 0 / 258 / 1161 / 0 / 0 / 0 |
| card/discard | 1040 | 50% | 200 / 385 / 427 / 27 / 1 / 0 |
| mulligan | 968 | 27% | 0 / 968 / 0 / 0 / 0 / 0 |
| gig/swapGive | 889 | 34% | 31 / 49 / 444 / 365 / 0 / 0 |
| gig/swapTake | 889 | 34% | 58 / 105 / 408 / 305 / 13 / 0 |
| card/playFromTrash | 884 | 63% | 355 / 245 / 257 / 27 / 0 / 0 |
| yesno/addToHand | 729 | 100% | 0 / 729 / 0 / 0 / 0 / 0 |
| unit/mustAttack | 578 | 69% | 260 / 204 / 111 / 3 / 0 / 0 |
| unit/spend | 565 | 73% | 258 / 173 / 134 / 0 / 0 / 0 |
| yesno/discardFor | 498 | 100% | 0 / 498 / 0 / 0 / 0 / 0 |
| gigValue/adjust | 408 | 15% | 0 / 23 / 79 / 61 / 115 / 130 |
| gigValue/setGig | 350 | 8% | 0 / 5 / 24 / 20 / 49 / 252 |
| mode/mode | 330 | 86% | 0 / 46 / 284 / 0 / 0 / 0 |
| unit/weaken | 297 | 73% | 127 / 83 / 86 / 1 / 0 / 0 |
| card/freePlay | 273 | 62% | 0 / 103 / 139 / 29 / 2 / 0 |
| unit/ready | 263 | 100% | 0 / 263 / 0 / 0 / 0 / 0 |
| unit/cantAttack | 245 | 61% | 76 / 76 / 91 / 2 / 0 / 0 |
| unit/sacrifice | 94 | 94% | 73 / 15 / 6 / 0 / 0 / 0 |
| unit/stealMod | 92 | 72% | 19 / 35 / 38 / 0 / 0 / 0 |
| unit/call | 70 | 100% | 0 / 30 / 40 / 0 / 0 / 0 |
| mode/foolOnTheHill | 9 | 33% | 0 / 9 / 0 / 0 / 0 / 0 |
| yesno/draw | 9 | 100% | 0 / 9 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 1680 attacks. Reacted to 755 (deck won 43% (39–48) n=551): stole 270, stoleNothing 65, attackerGone 1, targetGone 401, bothGone 18. Let 925 resolve (43% (39–48) n=454): stole 633, stoleNothing 6, attackerGone 2, targetGone 256, bothGone 28. Choices: call 431, block 340, endReact 1034, play 79.

## Showdown week Dec 3 #8: Alt / Jackie / Hanako (BBG) — 968 games, 50% won, 46020 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1518 | 53% (49–57) n=628 | 1606 → 1373 | 15% | 176 / 612 / 730 | 71% (66–76) n=368 | 56% (50–63) n=236 | 37% (32–42) n=313 |
| Jacked-In Voodoo Boy | played | 1178 | 51% (47–54) n=784 | 1746 → 1100 | 37% | 513 / 344 / 321 | 63% (59–67) n=478 | 40% (34–46) n=268 | 23% (17–29) n=177 |
| Pepe Najarro: Working Doubles | played | 1152 | 51% (47–54) n=768 | 1802 → 1136 | 37% | 473 / 371 / 308 | 61% (56–66) n=429 | 46% (40–51) n=321 | 28% (22–35) n=197 |
| Alt Cunningham: Soulkiller Architect | ability | 1076 | 49% (45–52) n=697 | 2885 → 1036 | 64% | 14 / 224 / 838 | 69% (64–73) n=412 | 43% (35–51) n=131 | 17% (13–21) n=319 |
| Synapse Burnout | sold | 1042 | 49% (46–53) n=702 | 1332 → 1042 | 22% | 547 / 204 / 291 | 62% (57–67) n=372 | 43% (37–49) n=277 | 27% (21–33) n=203 |
| Jacked-In Voodoo Boy | attacked | 998 | 55% (51–59) n=534 | 966 → 842 | 13% | 145 / 307 / 546 | 69% (63–73) n=343 | 56% (47–63) n=144 | 33% (27–40) n=207 |
| Hanako Arasaka: Daughter of the Emperor | ability | 915 | 40% (36–44) n=603 | 2868 → 915 | 68% | 23 / 218 / 674 | 62% (57–67) n=334 | 27% (20–36) n=125 | 10% (7–14) n=291 |
| MT0D12 Flathead | attacked | 828 | 55% (50–60) n=374 | 871 → 771 | 11% | 0 / 376 / 452 | 72% (66–78) n=220 | 58% (47–67) n=90 | 40% (33–47) n=189 |
| Chrome Reverie | sold | 782 | 50% (46–54) n=596 | 1441 → 782 | 46% | 353 / 210 / 219 | 60% (55–65) n=338 | 45% (38–52) n=185 | 30% (23–38) n=147 |
| Floor It | sold | 774 | 51% (47–55) n=592 | 1491 → 774 | 48% | 351 / 201 / 222 | 67% (61–72) n=279 | 46% (40–52) n=237 | 29% (22–36) n=157 |
| Lizzy Wizzy: Delicate Weapon | played | 746 | 48% (44–52) n=599 | 2395 → 743 | 69% | 34 / 387 / 325 | 64% (58–69) n=324 | 42% (34–52) n=111 | 27% (22–33) n=233 |
| Jackie Welles: Pour One Out For Me | called | 726 | 52% (48–56) n=726 | 726 → 726 | 0% | 227 / 373 / 126 | 63% (59–67) n=484 | 36% (29–45) n=143 | 20% (13–29) n=99 |
| Alt Cunningham: Soulkiller Architect | called | 690 | 52% (48–55) n=690 | 690 → 690 | 0% | 187 / 375 / 128 | 63% (59–68) n=462 | 32% (25–42) n=114 | 23% (16–31) n=114 |
| Hanako Arasaka: Daughter of the Emperor | called | 687 | 52% (48–55) n=687 | 687 → 687 | 0% | 199 / 366 / 122 | 63% (59–67) n=463 | 31% (24–39) n=139 | 24% (16–34) n=85 |
| Take Control | sold | 673 | 49% (45–53) n=528 | 1941 → 673 | 65% | 169 / 296 / 208 | 60% (54–65) n=276 | 48% (40–56) n=146 | 30% (24–37) n=163 |

(28 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23072 | 9% | 0 / 2012 / 6007 / 10079 / 4929 / 45 |
| gig/steal | 3988 | 34% | 282 / 785 / 1740 / 1155 / 26 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 2495 | 21% | 0 / 79 / 704 / 1002 / 583 / 127 |
| react | 2459 | 52% | 0 / 1428 / 1011 / 20 / 0 / 0 |
| unit/bottomdeck | 1812 | 79% | 1172 / 310 / 322 / 8 / 0 / 0 |
| card/discard | 1292 | 67% | 223 / 664 / 403 / 2 / 0 / 0 |
| mulligan | 968 | 41% | 0 / 968 / 0 / 0 / 0 / 0 |
| gig/swapGive | 915 | 40% | 38 / 78 / 443 / 355 / 1 / 0 |
| gig/swapTake | 915 | 28% | 52 / 90 / 406 / 356 / 11 / 0 |
| unit/weaken | 688 | 65% | 250 / 226 / 210 / 2 / 0 / 0 |
| unit/ready | 681 | 100% | 0 / 453 / 228 / 0 / 0 / 0 |
| card/playFromTrash | 679 | 67% | 275 / 209 / 188 / 7 / 0 / 0 |
| card/freePlay | 661 | 59% | 0 / 195 / 422 / 44 / 0 / 0 |
| yesno/discardFor | 342 | 99% | 0 / 342 / 0 / 0 / 0 / 0 |
| mode/mode | 314 | 94% | 0 / 18 / 296 / 0 / 0 / 0 |
| unit/stealMod | 307 | 62% | 78 / 96 / 130 / 3 / 0 / 0 |
| unit/cantAttack | 235 | 55% | 64 / 86 / 84 / 1 / 0 / 0 |
| unit/sacrifice | 104 | 92% | 81 / 14 / 9 / 0 / 0 / 0 |
| unit/call | 97 | 100% | 0 / 39 / 58 / 0 / 0 / 0 |
| unit/pump | 85 | 53% | 7 / 33 / 44 / 1 / 0 / 0 |
| card/discardForNothing | 24 | 0% | 0 / 15 / 9 / 0 / 0 / 0 |
| mode/foolOnTheHill | 8 | 50% | 0 / 8 / 0 / 0 / 0 / 0 |
| yesno/draw | 6 | 100% | 0 / 6 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 1 | 0% | 0 / 1 / 0 / 0 / 0 / 0 |

Reaction windows: 2160 attacks. Reacted to 1034 (deck won 43% (39–46) n=663): stole 409, stoleNothing 166, attackerGone 55, targetGone 365, bothGone 39. Let 1126 resolve (43% (39–48) n=526): stole 823, stoleNothing 9, attackerGone 4, targetGone 253, bothGone 37. Choices: call 572, endReact 1267, play 345, block 275.

## Showdown week Dec 3 #9: Alt / Jackie / Hanako (BBG) — 968 games, 51% won, 48864 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| Pepe Najarro: Working Doubles | attacked | 1516 | 55% (51–59) n=662 | 1598 → 1356 | 15% | 158 / 648 / 710 | 70% (66–75) n=406 | 58% (52–65) n=236 | 40% (35–46) n=317 |
| Alt Cunningham: Soulkiller Architect | ability | 1391 | 47% (44–51) n=771 | 2980 → 1353 | 55% | 14 / 313 / 1064 | 67% (63–71) n=488 | 36% (28–44) n=149 | 14% (11–18) n=357 |
| Jacked-In Voodoo Boy | attacked | 1386 | 55% (51–59) n=639 | 1365 → 1152 | 16% | 146 / 459 / 781 | 70% (65–74) n=438 | 54% (47–61) n=183 | 32% (26–37) n=266 |
| Jacked-In Voodoo Boy | played | 1349 | 52% (48–55) n=827 | 1765 → 1255 | 29% | 591 / 349 / 409 | 61% (57–65) n=546 | 41% (35–47) n=282 | 23% (17–30) n=159 |
| Pepe Najarro: Working Doubles | played | 1286 | 51% (48–54) n=817 | 1779 → 1265 | 29% | 447 / 435 / 404 | 62% (58–67) n=471 | 46% (41–52) n=326 | 22% (17–27) n=218 |
| Maman Brigitte: Spirit of Death | played | 1159 | 54% (50–57) n=767 | 1684 → 1155 | 31% | 354 / 338 / 467 | 63% (59–68) n=447 | 52% (45–58) n=229 | 34% (29–40) n=260 |
| Maman Brigitte: Spirit of Death | attacked | 1078 | 58% (54–62) n=563 | 1246 → 985 | 21% | 0 / 466 / 612 | 75% (70–79) n=359 | 63% (55–70) n=148 | 35% (29–42) n=219 |
| Hanako Arasaka: Daughter of the Emperor | ability | 980 | 39% (35–43) n=587 | 2890 → 980 | 66% | 28 / 256 / 696 | 56% (51–61) n=356 | 28% (21–36) n=125 | 9% (6–13) n=279 |
| Floor It | sold | 863 | 52% (48–56) n=650 | 1513 → 863 | 43% | 358 / 218 / 287 | 64% (58–69) n=322 | 48% (42–54) n=247 | 27% (21–34) n=176 |
| Peace Offering | sold | 778 | 49% (45–53) n=597 | 1469 → 778 | 47% | 401 / 169 / 208 | 60% (54–65) n=304 | 45% (39–52) n=230 | 26% (19–33) n=141 |
| Alt Cunningham: Soulkiller Architect | called | 748 | 54% (50–57) n=748 | 748 → 748 | 0% | 239 / 391 / 118 | 63% (58–67) n=528 | 38% (31–47) n=141 | 23% (15–33) n=79 |
| Jackie Welles: Pour One Out For Me | called | 742 | 51% (48–55) n=742 | 742 → 742 | 0% | 255 / 366 / 121 | 59% (55–64) n=510 | 41% (33–48) n=153 | 22% (14–32) n=79 |
| Trust No One | sold | 729 | 49% (45–53) n=561 | 1399 → 729 | 48% | 323 / 184 / 222 | 59% (53–65) n=282 | 48% (41–55) n=211 | 29% (22–36) n=154 |
| Hanako Arasaka: Daughter of the Emperor | called | 714 | 52% (48–56) n=714 | 714 → 714 | 0% | 234 / 355 / 125 | 62% (57–66) n=467 | 41% (34–49) n=153 | 22% (15–32) n=94 |
| Les Élémens | played | 645 | 54% (50–59) n=523 | 1497 → 640 | 57% | 137 / 276 / 232 | 65% (59–70) n=262 | 46% (39–54) n=163 | 41% (33–49) n=155 |

(31 more card uses in the JSON report.)

Legal but never taken: Jacked-In Voodoo Boy (reaction, legal in 20 turns), Take Control (played, legal in 1460 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24014 | 8% | 0 / 1776 / 6007 / 10384 / 5687 / 160 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gig/steal | 3779 | 40% | 373 / 872 / 1770 / 751 / 13 / 0 |
| react | 1965 | 53% | 0 / 1149 / 807 / 9 / 0 / 0 |
| unit/bottomdeck | 1871 | 85% | 1428 / 281 / 160 / 2 / 0 / 0 |
| card/search | 1852 | 57% | 0 / 400 / 1452 / 0 / 0 / 0 |
| gigValue/adjust | 1739 | 21% | 0 / 47 / 436 / 662 / 519 / 75 |
| card/discard | 1714 | 44% | 281 / 539 / 828 / 65 / 1 / 0 |
| card/playFromTrash | 1020 | 54% | 328 / 288 / 356 / 47 / 1 / 0 |
| gig/swapGive | 980 | 33% | 29 / 80 / 488 / 383 / 0 / 0 |
| gig/swapTake | 980 | 32% | 65 / 123 / 442 / 342 / 8 / 0 |
| mulligan | 968 | 33% | 0 / 968 / 0 / 0 / 0 / 0 |
| yesno/discardFor | 845 | 99% | 0 / 845 / 0 / 0 / 0 / 0 |
| unit/ready | 527 | 100% | 0 / 349 / 178 / 0 / 0 / 0 |
| mode/mode | 485 | 94% | 0 / 29 / 456 / 0 / 0 / 0 |
| unit/weaken | 481 | 72% | 169 / 172 / 140 / 0 / 0 / 0 |
| gigValue/setGig | 416 | 10% | 0 / 12 / 23 / 35 / 66 / 280 |
| card/freePlay | 339 | 51% | 0 / 57 / 202 / 77 / 3 / 0 |
| unit/adrenaline | 299 | 61% | 133 / 102 / 64 / 0 / 0 / 0 |
| unit/cantAttack | 263 | 67% | 89 / 91 / 83 / 0 / 0 / 0 |
| unit/stealMod | 229 | 71% | 39 / 104 / 86 / 0 / 0 / 0 |
| unit/sacrifice | 103 | 94% | 82 / 18 / 3 / 0 / 0 / 0 |
| unit/call | 74 | 100% | 0 / 34 / 40 / 0 / 0 / 0 |
| unit/equip | 22 | 73% | 0 / 0 / 16 / 6 / 0 / 0 |
| mode/foolOnTheHill | 12 | 58% | 0 / 12 / 0 / 0 / 0 / 0 |
| yesno/draw | 12 | 100% | 0 / 12 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 3 | 33% | 0 / 3 / 0 / 0 / 0 / 0 |

Reaction windows: 1799 attacks. Reacted to 827 (deck won 42% (39–46) n=603): stole 403, stoleNothing 166, attackerGone 4, targetGone 229, bothGone 25. Let 972 resolve (45% (40–50) n=458): stole 686, stoleNothing 2, attackerGone 2, targetGone 259, bothGone 23. Choices: play 317, call 495, endReact 1032, block 121.

## Smash the Curve — 968 games, 63% won, 40826 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1266 | 62% (58–66) n=552 | 1535 → 1142 | 26% | 113 / 516 / 637 | 81% (76–85) n=278 | 67% (60–74) n=176 | 53% (48–58) n=340 |
| Pepe Najarro: Working Doubles | attacked | 1252 | 65% (61–69) n=564 | 1521 → 1157 | 24% | 120 / 509 / 623 | 84% (79–88) n=282 | 67% (60–74) n=180 | 59% (54–64) n=360 |
| Animals Wrecker | attacked | 1087 | 73% (69–77) n=502 | 1083 → 1014 | 6% | 0 / 313 / 774 | 92% (88–94) n=252 | 92% (85–96) n=107 | 66% (61–71) n=357 |
| Synapse Burnout | sold | 851 | 61% (57–65) n=626 | 1283 → 851 | 34% | 455 / 216 / 180 | 65% (60–70) n=305 | 60% (53–66) n=234 | 53% (46–59) n=205 |
| Yorinobu Arasaka: Steel Dragon | played | 837 | 68% (65–72) n=638 | 1016 → 837 | 18% | 0 / 351 / 486 | 84% (78–88) n=227 | 77% (67–85) n=84 | 61% (56–65) n=404 |
| 6th Street Recruits | played | 825 | 61% (57–64) n=623 | 1634 → 819 | 50% | 459 / 186 / 180 | 68% (62–73) n=302 | 58% (52–64) n=277 | 39% (32–48) n=140 |
| Peace Offering | sold | 824 | 62% (58–66) n=641 | 1717 → 824 | 52% | 311 / 332 / 181 | 66% (61–72) n=273 | 64% (57–70) n=193 | 56% (50–62) n=264 |
| Pepe Najarro: Working Doubles | played | 823 | 63% (59–66) n=625 | 1680 → 814 | 52% | 460 / 179 / 184 | 69% (64–74) n=284 | 62% (56–68) n=268 | 49% (42–57) n=165 |
| Animals Wrecker | played | 800 | 67% (63–70) n=637 | 1135 → 800 | 30% | 0 / 571 / 229 | 74% (68–79) n=240 | 76% (67–82) n=123 | 62% (57–67) n=357 |
| V: Streetkid | attacked | 781 | 50% (45–54) n=482 | 959 → 781 | 19% | 92 / 256 / 433 | 65% (60–71) n=280 | 63% (52–74) n=71 | 34% (28–40) n=234 |
| Yorinobu Arasaka: Steel Dragon | attacked | 775 | 79% (75–82) n=475 | 765 → 723 | 5% | 0 / 0 / 775 | 95% (92–97) n=243 | 90% (82–94) n=97 | 69% (64–75) n=278 |
| V: Streetkid | called | 749 | 64% (60–67) n=749 | 749 → 749 | 0% | 345 / 231 / 173 | 69% (65–73) n=489 | 57% (48–66) n=116 | 50% (42–58) n=144 |
| Bonnie and Clyde | sold | 735 | 62% (58–66) n=567 | 2370 → 735 | 69% | 93 / 310 / 332 | 72% (66–77) n=225 | 74% (65–82) n=105 | 52% (47–58) n=307 |
| Adam Smasher: Ender of Legends | called | 728 | 62% (58–65) n=728 | 728 → 728 | 0% | 347 / 208 / 173 | 68% (63–72) n=480 | 63% (54–71) n=111 | 42% (34–50) n=137 |
| Saburo Arasaka: Stubborn Patriarch | called | 724 | 64% (60–67) n=724 | 724 → 724 | 0% | 313 / 218 / 193 | 70% (65–74) n=494 | 64% (54–73) n=94 | 43% (35–51) n=136 |

(32 more card uses in the JSON report.)

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23055 | 9% | 0 / 2089 / 6253 / 8775 / 5754 / 184 |
| gig/steal | 5930 | 30% | 320 / 775 / 2680 / 2133 / 22 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 2422 | 65% | 0 / 1589 / 822 / 11 / 0 / 0 |
| unit/defeat | 1035 | 64% | 347 / 310 / 359 / 19 / 0 / 0 |
| mulligan | 968 | 21% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/search | 796 | 69% | 354 / 220 / 156 / 63 / 3 / 0 |
| card/playFree | 788 | 77% | 0 / 222 / 528 / 38 / 0 / 0 |
| gigValue/adjust | 558 | 7% | 0 / 19 / 107 / 39 / 67 / 326 |
| unit/equip | 505 | 84% | 76 / 132 / 257 / 40 / 0 / 0 |
| unit/ready | 274 | 95% | 0 / 238 / 36 / 0 / 0 / 0 |
| gigValue/setGig | 232 | 16% | 0 / 0 / 6 / 30 / 35 / 161 |
| unit/pump | 135 | 77% | 63 / 33 / 39 / 0 / 0 / 0 |
| unit/sacrifice | 117 | 82% | 76 / 14 / 26 / 1 / 0 / 0 |
| card/discard | 63 | 56% | 15 / 20 / 24 / 4 / 0 / 0 |
| card/defeat | 34 | 100% | 32 / 2 / 0 / 0 / 0 / 0 |
| yesno/draw | 34 | 100% | 0 / 34 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 6 | 33% | 0 / 6 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 2232 attacks. Reacted to 775 (deck won 58% (54–62) n=559): stole 355, stoleNothing 1, attackerGone 60, targetGone 304, bothGone 54, noneGone 1. Let 1457 resolve (63% (59–66) n=606): stole 1006, stoleNothing 10, attackerGone 15, targetGone 364, bothGone 62. Choices: endReact 1572, play 86, call 470, block 294.

## The Red Chrome - Aggro — 968 games, 38% won, 35588 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| 6th Street Recruits | attacked | 1199 | 39% (35–43) n=561 | 1561 → 1077 | 31% | 131 / 478 / 590 | 65% (58–71) n=211 | 46% (39–53) n=178 | 33% (29–38) n=377 |
| Animals Wrecker | attacked | 1097 | 48% (44–53) n=477 | 1043 → 989 | 5% | 0 / 276 / 821 | 78% (71–84) n=145 | 73% (64–81) n=97 | 43% (38–48) n=401 |
| Detonate | sold | 935 | 39% (35–43) n=685 | 1194 → 935 | 22% | 530 / 196 / 209 | 46% (40–51) n=295 | 38% (33–44) n=265 | 28% (23–34) n=231 |
| Over the Edge | sold | 866 | 41% (37–45) n=647 | 1880 → 866 | 54% | 235 / 384 / 247 | 46% (40–52) n=242 | 47% (40–55) n=169 | 36% (31–41) n=341 |
| 6th Street Recruits | played | 845 | 38% (35–42) n=638 | 1479 → 842 | 43% | 517 / 171 / 157 | 44% (39–50) n=297 | 37% (32–43) n=286 | 23% (17–31) n=149 |
| Carnage at the Colosseum | sold | 833 | 40% (36–44) n=627 | 2507 → 833 | 67% | 80 / 359 / 394 | 53% (46–59) n=196 | 40% (32–49) n=127 | 34% (29–39) n=388 |
| Animals Wrecker | played | 806 | 42% (38–46) n=624 | 1019 → 806 | 21% | 0 / 528 / 278 | 57% (50–64) n=172 | 57% (48–66) n=119 | 33% (29–38) n=398 |
| Mantis Blades | sold | 744 | 38% (34–42) n=603 | 957 → 744 | 22% | 440 / 137 / 167 | 43% (38–49) n=283 | 38% (31–44) n=210 | 30% (23–37) n=175 |
| V: Streetkid | attacked | 732 | 29% (25–33) n=473 | 924 → 732 | 21% | 109 / 212 / 411 | 44% (38–51) n=234 | 49% (38–61) n=69 | 16% (12–21) n=256 |
| Adam Smasher: Ender of Legends | called | 718 | 39% (35–42) n=718 | 718 → 718 | 0% | 306 / 183 / 229 | 49% (44–54) n=449 | 25% (18–33) n=127 | 18% (13–25) n=142 |
| V: Streetkid | called | 703 | 38% (34–42) n=703 | 703 → 703 | 0% | 359 / 160 / 184 | 45% (41–50) n=445 | 31% (23–40) n=119 | 21% (15–28) n=139 |
| Royce: Psycho on the Edge | called | 695 | 38% (34–41) n=695 | 695 → 695 | 0% | 295 / 185 / 215 | 47% (42–52) n=444 | 21% (15–29) n=118 | 21% (15–29) n=133 |
| Valentino Guerrera | attacked | 659 | 37% (32–42) n=389 | 1003 → 612 | 39% | 53 / 199 / 407 | 62% (53–70) n=118 | 56% (47–65) n=116 | 27% (22–33) n=265 |
| Valentino Guerrera | played | 658 | 34% (30–39) n=520 | 2189 → 625 | 71% | 283 / 152 / 223 | 48% (41–55) n=207 | 29% (24–36) n=218 | 23% (17–30) n=157 |
| Appetite for Destruction | sold | 631 | 38% (34–43) n=542 | 959 → 631 | 34% | 301 / 185 / 145 | 42% (36–49) n=212 | 41% (34–49) n=177 | 31% (25–38) n=198 |

(34 more card uses in the JSON report.)

Legal but never taken: V: Streetkid (Legend play, legal in 1803 turns), Royce: Psycho on the Edge (Legend play, legal in 2038 turns), Appetite for Destruction (played, legal in 797 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 21699 | 8% | 0 / 1707 / 5921 / 8495 / 5349 / 227 |
| gig/steal | 5260 | 26% | 205 / 522 / 2056 / 2442 / 35 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 1768 | 66% | 0 / 1188 / 577 / 3 / 0 / 0 |
| mulligan | 968 | 35% | 0 / 968 / 0 / 0 / 0 / 0 |
| unit/defeat | 486 | 59% | 130 / 129 / 209 / 18 / 0 / 0 |
| card/playFree | 399 | 66% | 0 / 137 / 247 / 15 / 0 / 0 |
| gigValue/adjust | 354 | 9% | 0 / 25 / 69 / 47 / 17 / 196 |
| card/search | 274 | 88% | 197 / 27 / 29 / 21 / 0 / 0 |
| unit/equip | 255 | 86% | 67 / 104 / 71 / 13 / 0 / 0 |
| unit/sacrifice | 95 | 85% | 58 / 23 / 13 / 1 / 0 / 0 |
| card/discard | 75 | 51% | 13 / 16 / 44 / 2 / 0 / 0 |
| unit/pump | 38 | 95% | 33 / 4 / 1 / 0 / 0 / 0 |
| card/defeat | 26 | 88% | 22 / 2 / 2 / 0 / 0 / 0 |
| yesno/draw | 12 | 100% | 0 / 12 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 40% | 0 / 5 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 2 | 0% | 0 / 2 / 0 / 0 / 0 / 0 |

Reaction windows: 1673 attacks. Reacted to 572 (deck won 34% (30–38) n=465): stole 350, stoleNothing 1, attackerGone 8, targetGone 201, bothGone 12. Let 1101 resolve (37% (33–42) n=490): stole 754, stoleNothing 12, attackerGone 1, targetGone 293, bothGone 41. Choices: endReact 1166, block 154, call 442, play 6.

## YYB Rogue Gear — 968 games, 44% won, 44644 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| V: Corporate Exile | attacked | 1719 | 42% (39–46) n=851 | 1953 → 1719 | 12% | 185 / 650 / 884 | 52% (48–56) n=580 | 44% (37–51) n=194 | 32% (27–37) n=330 |
| Psycho Squad | attacked | 1295 | 47% (43–51) n=536 | 1477 → 1204 | 18% | 183 / 482 / 630 | 59% (53–64) n=325 | 53% (47–59) n=237 | 35% (29–41) n=250 |
| Dying Night: V's Pistol | sold | 903 | 44% (40–48) n=665 | 1853 → 903 | 51% | 346 / 292 / 265 | 53% (48–58) n=374 | 42% (35–48) n=212 | 24% (18–31) n=188 |
| Psycho Squad | played | 893 | 46% (43–50) n=652 | 1651 → 886 | 46% | 424 / 239 / 230 | 51% (46–56) n=352 | 50% (44–56) n=272 | 24% (18–32) n=136 |
| V: Corporate Exile | Go Solo (self-paid 883) | 883 | 42% (38–45) n=883 | 1061 → 883 | 17% | 205 / 385 / 293 | 48% (44–52) n=529 | 31% (24–38) n=153 | 33% (27–40) n=201 |
| River Ward: Detective on the Hunt | ability | 878 | 41% (37–45) n=557 | 3308 → 878 | 73% | 68 / 179 / 631 | 58% (53–63) n=343 | 24% (17–32) n=118 | 14% (10–19) n=229 |
| The Heist | sold | 861 | 43% (39–47) n=640 | 1557 → 861 | 45% | 328 / 286 / 247 | 48% (43–54) n=346 | 41% (34–48) n=205 | 31% (25–38) n=196 |
| Zetatech Faceplate | sold | 854 | 42% (39–46) n=626 | 2719 → 854 | 69% | 120 / 346 / 388 | 51% (46–56) n=358 | 42% (34–50) n=147 | 26% (20–32) n=234 |
| V: Corporate Exile | called | 819 | 44% (41–47) n=819 | 819 → 819 | 0% | 441 / 244 / 134 | 50% (46–54) n=547 | 27% (21–34) n=175 | 41% (32–51) n=97 |
| Trauma Team Operatives | played | 819 | 45% (41–49) n=609 | 1822 → 793 | 56% | 11 / 301 / 507 | 58% (53–63) n=373 | 41% (32–51) n=100 | 20% (15–26) n=215 |
| River Ward: Detective on the Hunt | called | 802 | 44% (40–47) n=802 | 802 → 802 | 0% | 384 / 246 / 172 | 50% (46–54) n=560 | 32% (25–40) n=162 | 24% (16–34) n=80 |
| Viktor Vektor: Sit Down and Relax | called | 771 | 44% (40–47) n=771 | 771 → 771 | 0% | 351 / 253 / 167 | 52% (48–57) n=524 | 32% (25–39) n=149 | 15% (10–24) n=98 |
| Trauma Team Operatives | attacked | 764 | 48% (44–53) n=431 | 779 → 700 | 10% | 1 / 97 / 666 | 70% (63–75) n=225 | 57% (47–67) n=87 | 28% (22–34) n=227 |
| Dexter DeShawn: One Last Chance | attacked | 679 | 48% (43–53) n=369 | 892 → 660 | 26% | 61 / 262 / 356 | 60% (53–66) n=215 | 54% (45–63) n=116 | 27% (21–34) n=159 |
| Modded Kusanagi | played | 641 | 36% (31–40) n=431 | 1790 → 641 | 64% | 0 / 76 / 565 | 59% (52–66) n=167 | 51% (40–62) n=74 | 17% (13–21) n=284 |

(36 more card uses in the JSON report.)

Legal but never taken: Safety Override (played, legal in 1255 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 24636 | 8% | 0 / 2061 / 6230 / 10399 / 5801 / 145 |
| gig/steal | 4934 | 41% | 656 / 1038 / 1815 / 1404 / 21 / 0 |
| gig/rollIn | 3872 | 100% | 0 / 968 / 2904 / 0 / 0 / 0 |
| react | 3466 | 68% | 0 / 2170 / 1284 / 12 / 0 / 0 |
| gigValue/adjust | 2503 | 10% | 0 / 0 / 135 / 506 / 1533 / 329 |
| unit/equip | 1653 | 76% | 232 / 406 / 925 / 90 / 0 / 0 |
| card/search | 1099 | 83% | 42 / 652 / 404 / 1 / 0 / 0 |
| mulligan | 968 | 14% | 0 / 968 / 0 / 0 / 0 / 0 |
| card/playFree | 556 | 94% | 425 / 115 / 16 / 0 / 0 / 0 |
| card/trash | 463 | 52% | 0 / 463 / 0 / 0 / 0 / 0 |
| unit/sacrifice | 305 | 52% | 107 / 119 / 77 / 2 / 0 / 0 |
| card/discard | 80 | 31% | 7 / 18 / 41 / 14 / 0 / 0 |
| unit/protect | 58 | 62% | 17 / 26 / 15 / 0 / 0 / 0 |
| yesno/playFree | 29 | 100% | 0 / 29 / 0 / 0 / 0 / 0 |
| yesno/draw | 11 | 100% | 0 / 11 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 6 | 17% | 0 / 6 / 0 / 0 / 0 / 0 |
| mode/rivalChoice | 5 | 0% | 0 / 5 / 0 / 0 / 0 / 0 |

Reaction windows: 3083 attacks. Reacted to 933 (deck won 40% (36–43) n=620): stole 294, attackerGone 12, targetGone 504, bothGone 78, noneGone 45. Let 2150 resolve (41% (37–45) n=718): stole 1599, stoleNothing 9, attackerGone 1, targetGone 467, bothGone 73, noneGone 1. Choices: endReact 2345, call 356, block 498, ability 151, play 116.

## YYY Adam v1 - Ready for Brawl — 968 games, 45% won, 45826 decisions

| Card | Use | Uses | Win rate in games used (95%) | Legal turns → used | Not chosen | Early / mid / late uses | Ahead | Even | Behind |
|---|---|---|---|---|---|---|---|---|---|
| MaxTac Suppression Team | attacked | 1159 | 51% (47–56) n=522 | 1342 → 1073 | 20% | 0 / 496 / 663 | 67% (61–72) n=274 | 62% (53–70) n=123 | 43% (37–48) n=327 |
| Dexter DeShawn: One Last Chance | played | 1128 | 46% (43–50) n=748 | 1563 → 1078 | 31% | 442 / 402 / 284 | 59% (54–63) n=379 | 38% (33–44) n=302 | 38% (32–45) n=232 |
| Dexter DeShawn: One Last Chance | attacked | 1087 | 51% (47–55) n=535 | 1525 → 1001 | 34% | 138 / 448 / 501 | 70% (64–75) n=247 | 48% (41–55) n=178 | 44% (39–50) n=302 |
| The Heist | sold | 1081 | 47% (43–50) n=739 | 1710 → 1081 | 37% | 428 / 346 / 307 | 56% (51–61) n=353 | 41% (35–47) n=256 | 36% (31–41) n=299 |
| Augmented Negotiators | played | 1064 | 48% (45–52) n=731 | 2360 → 1007 | 57% | 144 / 491 / 429 | 64% (59–69) n=323 | 37% (30–43) n=219 | 39% (34–45) n=327 |
| Maelstrom Goons | played | 1014 | 46% (42–49) n=707 | 2010 → 956 | 52% | 257 / 440 / 317 | 58% (52–63) n=336 | 37% (31–43) n=238 | 38% (32–44) n=261 |
| Muamar Reyes: El Capitán | ability | 1002 | 43% (40–47) n=635 | 3694 → 1002 | 73% | 76 / 253 / 673 | 65% (60–70) n=368 | 26% (20–34) n=136 | 18% (14–23) n=295 |
| Safety Override | sold | 997 | 46% (42–50) n=689 | 1673 → 997 | 40% | 387 / 289 / 321 | 56% (51–61) n=342 | 41% (35–47) n=225 | 36% (30–42) n=273 |
| MaxTac Suppression Team | played | 993 | 48% (44–51) n=708 | 1678 → 988 | 41% | 320 / 310 / 363 | 61% (56–66) n=346 | 42% (36–49) n=230 | 33% (28–39) n=273 |
| Zetatech Faceplate | sold | 909 | 46% (42–50) n=660 | 2274 → 909 | 60% | 147 / 434 / 328 | 62% (56–68) n=265 | 41% (34–49) n=164 | 38% (33–43) n=339 |
| Maelstrom Goons | attacked | 867 | 51% (47–55) n=500 | 1266 → 787 | 38% | 74 / 307 / 486 | 71% (65–76) n=242 | 48% (39–56) n=141 | 41% (35–47) n=269 |
| Kerry Eurodyne: Axe, Attitude, Audience | called | 823 | 47% (43–50) n=823 | 823 → 823 | 0% | 470 / 255 / 98 | 55% (50–59) n=479 | 38% (32–44) n=230 | 31% (23–40) n=114 |
| River Ward: Detective on the Hunt | called | 801 | 45% (42–49) n=801 | 801 → 801 | 0% | 432 / 268 / 101 | 55% (51–60) n=474 | 32% (26–38) n=222 | 30% (22–40) n=105 |
| Muamar Reyes: El Capitán | called | 760 | 44% (41–48) n=760 | 760 → 760 | 0% | 508 / 181 / 71 | 56% (51–61) n=415 | 31% (26–38) n=239 | 27% (20–37) n=106 |
| The Relic: Experimental Biochip | sold | 741 | 46% (42–50) n=591 | 1703 → 741 | 56% | 407 / 126 / 208 | 55% (49–60) n=277 | 40% (34–46) n=244 | 39% (32–47) n=164 |

(23 more card uses in the JSON report.)

Legal but never taken: Safety Override (played, legal in 1694 turns).

| Decision type | Decisions | First-listed option taken | Options offered (1 / 2 / 3–5 / 6–10 / 11–20 / 21+) |
|---|---|---|---|
| main | 23315 | 8% | 0 / 1757 / 5723 / 9397 / 6208 / 230 |
| gig/steal | 4044 | 33% | 257 / 675 / 1748 / 1351 / 13 / 0 |
| gig/rollIn | 3872 | 0% | 0 / 968 / 2904 / 0 / 0 / 0 |
| gigValue/adjust | 3514 | 28% | 0 / 0 / 291 / 664 / 2103 / 456 |
| yesno/kerryReroll | 3050 | 62% | 0 / 3050 / 0 / 0 / 0 / 0 |
| react | 3024 | 62% | 0 / 1962 / 1059 / 3 / 0 / 0 |
| unit/equip | 1136 | 74% | 0 / 280 / 712 / 144 / 0 / 0 |
| mulligan | 968 | 26% | 0 / 968 / 0 / 0 / 0 / 0 |
| mode/muamarCall | 935 | 52% | 0 / 935 / 0 / 0 / 0 / 0 |
| unit/protect | 520 | 53% | 171 / 213 / 135 / 1 / 0 / 0 |
| card/trash | 464 | 50% | 0 / 464 / 0 / 0 / 0 / 0 |
| card/playFree | 392 | 85% | 278 / 50 / 54 / 10 / 0 / 0 |
| unit/sacrifice | 390 | 62% | 151 / 148 / 90 / 1 / 0 / 0 |
| card/discard | 82 | 40% | 15 / 23 / 33 / 11 / 0 / 0 |
| card/search | 62 | 79% | 28 / 29 / 5 / 0 / 0 / 0 |
| yesno/playFree | 32 | 100% | 0 / 32 / 0 / 0 / 0 / 0 |
| yesno/draw | 21 | 100% | 0 / 21 / 0 / 0 / 0 / 0 |
| mode/foolOnTheHill | 5 | 40% | 0 / 5 / 0 / 0 / 0 / 0 |

Reaction windows: 2656 attacks. Reacted to 982 (deck won 44% (40–47) n=669): stole 371, stoleNothing 1, attackerGone 13, targetGone 457, bothGone 91, noneGone 49. Let 1674 resolve (42% (38–46) n=650): stole 1265, stoleNothing 8, attackerGone 3, targetGone 361, bothGone 37. Choices: endReact 1883, play 81, call 435, block 515, ability 110.

## The bot’s own scores against outcomes (calibration check)

> Association only, like the rest of this report: the deciding side's win rate over its decisions, by the margin the bot claimed for its choice (its value minus the best other option's, in Gigs), and by whether the deep rollouts kept the 1-ply screen's top pick. A big claimed margin often comes in positions that are already won or lost, so a rising win rate is not proof the margins are right; a flat one says they carry little. Intervals use the game count (decisions in one game are not independent); under 20 games a cell shows only its counts.

| Bot | Scores | Scored | <0 Gigs | 0–0.05 Gigs | 0.05–0.15 Gigs | 0.15–0.5 Gigs | 0.5–1 Gigs | 1+ Gigs |
|---|---|---|---|---|---|---|---|---|
| hard | main deep | 2221739 | — | 50% (50–50) 826187 in 117612 games | 53% (52–53) 431652 in 114590 games | 53% (52–53) 329309 in 112360 games | 50% (50–50) 132069 in 78783 games | 54% (54–55) 502522 in 115642 games |
| hard | sell deep | 550645 | — | 50% (50–51) 463670 in 116313 games | 48% (47–49) 13551 in 12756 games | 50% (49–50) 20014 in 18588 games | 52% (51–53) 10893 in 10441 games | 54% (53–54) 42517 in 36735 games |
| hard | react deep | 285346 | 37% (37–38) 44708 in 25683 games | 39% (39–40) 111157 in 58716 games | 38% (37–39) 11845 in 10667 games | 41% (40–42) 25477 in 21983 games | 41% (41–42) 17773 in 15409 games | 46% (46–46) 74386 in 43195 games |

| Bot | Scores | Deep decisions | Rollouts kept the 1-ply pick | Rollouts overturned it | Overturned |
|---|---|---|---|---|---|
| hard | main deep | 2221739 | 52% (52–52) 1813386 in 118096 games | 52% (51–52) 408353 in 114015 games | 18% |
