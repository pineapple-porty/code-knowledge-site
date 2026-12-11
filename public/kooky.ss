# kooky.ss — a paragraph of wildly styled text
# Open /editor on the site and paste this in, or load it and hit Download .ss

{"The Curious Carnival of Words"}

align(center, bigtext(28, rainbow({"A Paragraph That Refuses to Be Boring"})))

'Once upon a time, {2+2} troublesome words escaped from a dictionary and
never looked back.'

bigtext(22, font("Georgia", italic({"The first word grew so"})))
bigtext(10, font("Courier New", spacing(6, {"small and spiky that"})))
bigtext(48, bold(color(char_pos*9, 255-char_pos*4, 120+char_pos*3, {"NOBODY COULD READ IT"})))
bigtext(16, font("monospace", upper({"without squinting sideways"})))

color(180, 30, 200, italic({"It slithered through sentences,"}))
color(30, 180, 60, bold({"cartwheeled over paragraphs,"}))
rainbow({"and dove headfirst into a rainbow,"})

underline(strikethrough(bigtext(20, {"emerging twice as dramatic"})))

align(right, smalltext(12, font("Georgia", italic({"(which is very dramatic for a word)"}))))

bigtext(26, color(220, 40, 40, {"BANG! "}))
bigtext(26, color(40, 90, 220, {"POW! "}))
bigtext(26, color(240, 180, 0, {"ZAP!"}))

spacing(2, font("Trebuchet MS", {"And that is why, to this very day,"}))
color(char_pos*6+40, 90, 220-char_pos*2, italic({"every paragraph with a little courage"}))
bigtext(18, bold(color(140, 40, 180, {"refuses to sit still on the page."})))

align(center, rainbow({"~ the end ~"}))
