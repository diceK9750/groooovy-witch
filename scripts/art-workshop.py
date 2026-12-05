"""Original, native-resolution artwork for GROOOOVY WITCH!!!. Python + Pillow."""
import argparse
import json
import math
from pathlib import Path
import random

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
INK = '#211a34'
TEAL = ('#184656', '#288a9c', '#7de5d9', '#d7fff0')
GOLD = ('#674159', '#ac704f', '#e6b46b', '#ffe4a1')
VIOLET = ('#403254', '#694589', '#a777d5', '#dab0ec')
ROSE = ('#6d3658', '#b6537f', '#e583ad', '#ffd2df')
ICE = ('#284065', '#477a9a', '#90d9e6', '#e9ffff')
FIRE = ('#6b2940', '#be4b49', '#ef8552', '#fff0a6')
PIXEL = Image.Resampling.NEAREST
W, H = 480, 270


def canvas(w, h):
    im = Image.new('RGBA', (w, h))
    return im, ImageDraw.Draw(im)


def poly(draw, color, points, outline=None):
    draw.polygon(points, fill=color, outline=outline)


def star(draw, x, y, size, color):
    poly(draw, color, [(x, y-size), (x+1, y-1), (x+size, y), (x+1, y+1),
                       (x, y+size), (x-1, y+1), (x-size, y), (x-1, y-1)])


def line(draw, color, points, width=1):
    draw.line(points, fill=color, width=width)


def gem(draw, x, y, rx, ry, colors):
    dark, mid, light, gleam = colors
    poly(draw, dark, [(x, y-ry), (x+rx, y-2), (x+rx-1, y+3), (x, y+ry),
                      (x-rx, y+2), (x-rx, y-2)], INK)
    poly(draw, mid, [(x, y-ry+1), (x+rx-1, y-2), (x, y+ry-1), (x-rx+1, y+1)])
    poly(draw, light, [(x, y-ry+2), (x+1, y-2), (x-2, y+4), (x-rx+2, y)])
    if rx > 3:
        draw.point((x-1, y-ry+3), fill=gleam)


def witch(state, frame):
    im, d = canvas(72, 64)
    drift = (0, 1, 2, 1, 0, -1)[frame % 6] if state != 'freeze' else 0
    cast = state in ('front', 'rear', 'vertical')
    sleeve = ((51 + frame % 2, 36), (16 - frame % 2, 34), (38, 21))[
        ('front', 'rear', 'vertical').index(state)] if cast else (45, 41)
    # Bristles, wrapped bindings, and the wooden shaft form one stable anchor.
    poly(d, '#693f50', [(7,45+drift),(18,43),(25,45),(26,50),(17,55),(3,54+drift),(7,51)], INK)
    poly(d, '#ab695a', [(9,46+drift),(20,45),(24,46),(23,49),(15,52),(5,53+drift)], None)
    line(d, '#e2a776', [(12,47),(19,46),(23,47)])
    line(d, '#d18a68', [(6,51+drift),(13,50),(19,48)])
    line(d, INK, [(23,48),(45,48),(60,45),(66,42)], 4)
    line(d, '#916056', [(23,47),(45,47),(60,44),(66,41)], 2)
    line(d, '#f0be7e', [(24,47),(37,47),(54,45),(62,43)])
    d.rectangle((20,45,23,51), fill='#d59b62', outline=INK)
    gem(d, 63, 43, 5, 5, TEAL)
    line(d, '#b2f3df', [(62,40),(62,43),(60,44)])
    d.point((64,42), fill='#eefff2')
    # Seated boots, stockings, cloak lining and the trailing gold stitching.
    poly(d, '#775480', [(35,44),(43,44),(50,48),(53,47),(57,49),(53,53),(46,52),(40,49),(34,49)], INK)
    poly(d, '#342944', [(45,49),(50,50),(53,48),(58,48),(58,51),(53,54),(47,53)], INK)
    line(d, '#b585b6', [(45,51),(50,51),(53,50)])
    poly(d, '#59416e', [(27,32),(35,34),(39,41),(35,49),(25,51+drift),(15,48+drift),(8,50+drift),
                        (13,43+drift),(20,39),(20,35)], INK)
    poly(d, '#895ab0', [(25,33),(32,35),(32,42),(26,45+drift),(16,46+drift),(12,47+drift),(20,41)], None)
    poly(d, '#a77bc3', [(24,35),(30,36),(26,42),(18,44),(20,41)], None)
    line(d, '#e1ad69', [(12,47+drift),(17,46+drift),(24,48+drift),(33,46)])
    line(d, '#a27052', [(14,49+drift),(17,48+drift),(24,50+drift),(31,49)])
    # Short side ponytail. Only its loose ends move through the flight cycle.
    poly(d, '#9d4f7c', [(33,18),(39,19),(38,27),(35,33),(31,37+drift),(26,39+drift),
                         (18,38+drift),(12,35+drift),(15,33+drift),(22,35+drift),
                         (26,31),(27,24)], INK)
    poly(d, '#da77a1', [(29,23),(35,21),(36,25),(33,33),(29,36+drift),(24,37+drift),
                         (16,35+drift),(23,36+drift),(28,32),(29,28)])
    line(d, '#f69ebb', [(18,35+drift),(24,35+drift),(29,31),(31,25)], 2)
    line(d, '#ffc0d4', [(23,35+drift),(27,33),(30,28)])
    # Torso, high collar and a right-facing three-quarter profile.
    poly(d, '#745298', [(31,31),(39,30),(43,34),(41,40),(43,43),(37,46),(29,43),(27,38)], INK)
    poly(d, '#ba87ce', [(33,33),(39,32),(39,36),(35,41),(30,39),(31,36)])
    line(d, '#f7d084', [(31,34),(36,37),(39,33)])
    gem(d, 36, 38, 2, 2, GOLD)
    poly(d, '#d98b92', [(34,23),(39,19),(45,19),(48,22),(49,25),(51,27),(50,29),(48,29),
                         (47,32),(44,34),(41,34),(37,32),(34,28)], INK)
    poly(d, '#ffd4b4', [(37,23),(41,21),(45,21),(48,23),(48,26),(50,27),(49,28),(47,28),
                         (46,31),(43,33),(41,32),(38,31),(37,28)])
    poly(d, '#ffe5c9', [(42,24),(46,23),(48,25),(47,27),(48,28),(46,30),(42,30),(40,28)])
    line(d, '#eea0a0', [(40,29),(42,29)])
    poly(d, '#fff0dc', [(41,25),(43,24),(46,24),(47,25),(46,27),(43,28),(41,27)])
    line(d, '#55314a', [(41,25),(43,24),(46,24),(47,25)])
    d.rectangle((44,25,45,27), fill='#294555')
    d.point((45,27), fill='#58a0ac')
    d.point((44,25), fill='#fff7e4')
    line(d, '#a4516b', [(44,31),(46,30)])
    poly(d, '#b85686', [(31,24),(34,19),(42,17),(48,19),(48,22),(45,21),(42,22),(39,24),
                         (38,29),(34,30),(32,28)], INK)
    poly(d, '#e981aa', [(33,23),(36,20),(43,19),(46,20),(42,21),(38,24),(36,27),(34,28)])
    line(d, '#ffc2d4', [(34,24),(36,22),(39,21),(42,20)])
    star(d, 33, 25, 3, '#d99861')
    star(d, 33, 25, 2, '#ffe9a9')
    # Twin brim tones, a silver star crest and a folded miniature witch hat.
    poly(d, '#48365b', [(22,21),(29,18),(32,15),(33,8),(36,4),(39,7),(44,8),(41,11),(44,16),
                         (50,18),(54,21),(48,23),(27,23),(20,22)], INK)
    poly(d, '#726397', [(24,21),(31,19),(33,16),(34,9),(36,6),(38,8),(40,9),(37,10),(37,16),
                         (44,18),(51,20),(46,21),(30,22)], None)
    poly(d, '#9a80b1', [(28,20),(34,17),(35,10),(36,8),(37,9),(36,15),(38,18),(33,20)], None)
    line(d, '#e3b47c', [(31,18),(35,18),(39,16),(44,17)])
    line(d, '#ad92c4', [(25,21),(32,20),(41,20),(47,19)])
    line(d, '#513963', [(30,22),(45,21),(49,21)])
    star(d, 37, 13, 2, '#e0eefa')
    # Sleeve pose follows the chosen attack direction; rider never mirrors.
    hand_x, hand_y = sleeve
    line(d, INK, [(37,35),(40 if hand_x > 36 else 29,38),(hand_x,hand_y)], 6)
    line(d, '#9f6fc0', [(37,35),(40 if hand_x > 36 else 29,38),(hand_x,hand_y)], 4)
    line(d, '#f1c27b', [(hand_x-1,hand_y+1),(hand_x+1,hand_y-1)], 2)
    d.rectangle((hand_x-1,hand_y-1,hand_x+1,hand_y), fill='#f7c5a4')
    if cast:
        spark_x = hand_x + (5 if state == 'front' else -4 if state == 'rear' else 0)
        spark_y = hand_y - (5 if state == 'vertical' else 1)
        star(d, spark_x, spark_y, 2+frame%2, {'front': GOLD[3], 'rear': TEAL[2], 'vertical': VIOLET[3]}[state])
    elif state == 'bomb':
        for j in range(3):
            a = frame/5*math.tau + j*math.tau/3
            star(d, round(36+26*math.cos(a)), round(35+15*math.sin(a)), 3, GOLD[3])
    elif state == 'hit':
        for i in range(4):
            star(d, 10+i*14, 25+(i%2)*15-frame, 2, FIRE[2])
    elif state == 'freeze':
        for x,y in [(20,31),(48,38),(26,50),(53,25)]:
            gem(d, x, y, 3+frame, 5, ICE)
    star(d, 36, 48, 4, '#195c69')
    star(d, 36, 48, 2, '#c5fff0')
    return im


def honey(frame, warning=False, ending=False):
    im, d = canvas(48, 48)
    rise = (0, 4, 7, 3, 0, -2)[frame % 6]
    for offset, colors in [(0, ICE), (5, TEAL)]:
        base = 14+offset
        poly(d, colors[0], [(21+offset,24),(13+offset,base-rise),(15+offset,base-5-rise),
                             (21+offset,base-4-rise),(26+offset,21)], INK)
        poly(d, colors[1], [(21+offset,22),(15+offset,base-rise),(17+offset,base-4-rise),
                             (21+offset,base-3-rise),(24+offset,20)])
        line(d, colors[2], [(17+offset,base-2-rise),(20+offset,base-rise),(22+offset,19)])
    poly(d, GOLD[0], [(14,21),(23,17),(32,19),(38,25),(33,30),(26,33),(17,30),(12,25)], INK)
    poly(d, GOLD[1], [(18,21),(26,19),(33,21),(36,25),(30,29),(25,30),(20,28)])
    poly(d, GOLD[2], [(23,21),(28,20),(34,23),(33,26),(28,28),(24,26)])
    line(d, INK, [(22,21),(21,25),(24,29)], 2)
    line(d, GOLD[3], [(26,22),(30,22),(32,23)])
    poly(d, '#835c68', [(9,24),(13,19),(18,19),(21,23),(18,28),(13,29),(9,27)], INK)
    line(d, '#d99977', [(10,21),(8,18),(7,18)])
    d.rectangle((12,23,14,24), fill=TEAL[3])
    line(d, GOLD[0], [(18,30),(17,33),(15,33)])
    line(d, GOLD[0], [(23,31),(22,34),(20,34)])
    return im


# Sprite outlines and internal facets are drawn around the fixed 48px-cell
# origin. Only the wing tips, fins and loose cloth change across a cycle.
ENEMY_COLORS = [GOLD, VIOLET, TEAL, ICE, FIRE, ROSE, GOLD, ICE, VIOLET,
                FIRE, TEAL, ROSE, GOLD, ICE, VIOLET]


def enemy_art(number, frame, cue=False):
    if number == 1:
        im = honey(frame)
        if cue:
            star(ImageDraw.Draw(im), 25,24,frame%3+2,GOLD[3])
        return im
    im,d=canvas(48,48)
    dark,mid,light,shine=ENEMY_COLORS[number-1]
    flap=(0,2,4,1,-1,-3)[frame%6]

    def face(x,y,glow=shine):
        d.rectangle((x,y,x+2,y+1),fill=glow)
        d.point((x+1,y+1),fill=INK)

    if number == 2:  # Spiral moth, two scalloped fans with individual veins.
        for sign in [-1,1]:
            p=lambda x,y:(x,24+sign*(y+flap))
            poly(d,dark,[p(21,0),p(8,6),p(6,13),p(12,17),p(20,15),p(28,17),
                         p(37,13),p(40,7),p(35,4),p(31,5),p(27,0)],INK)
            poly(d,mid,[p(21,2),p(9,9),p(11,13),p(17,15),p(25,12),p(31,14),p(36,9),p(31,7)])
            line(d,light,[p(16,14),p(11,12),p(12,8),p(17,6),p(20,9),p(17,11),p(15,9)])
            line(d,ICE[2],[p(29,11),p(33,13),p(36,9)])
        gem(d,22,24,5,5,VIOLET)
        line(d,mid,[(17,23),(13,19),(10,20)])
        face(18,23)
    elif number == 3:  # The pickup carrier has a visible amber pouch.
        for sign in [-1,1]:
            p=lambda x,y:(x,23+sign*y)
            poly(d,dark,[p(19,0),p(11,2),p(7,7+flap),p(4,13+flap),p(14,11),
                         p(16,9),p(21,11),p(27,8),p(31,4),p(28,0)],INK)
            line(d,mid,[p(8,9+flap),p(13,6),p(17,7),p(21,4)],2)
        poly(d,mid,[(12,24),(12,14),(16,17),(18,21),(21,16),(24,17),(23,26),(20,29),(15,29)],INK)
        face(13,23)
        line(d,light,[(16,26),(18,27)])
        gem(d,27,28,7,6,GOLD)
        star(d,28,28,2,GOLD[3])
    elif number in (4,5,6,7):  # Distinct beaks, crests, tails and feathers.
        profiles = {
            4: ([(23,23),(14,19),(6,9),(8,7),(14,10),(19,15),(25,16),(34,13),(41,16),(35,25)],14,10),
            5: ([(23,27),(7,23),(3,18),(11,17),(22,18),(32,9),(42,5),(40,13),(34,17),(39,16),(35,23)],12,10),
            6: ([(21,26),(11,22),(7,16),(17,16),(22,12),(31,17),(37,20),(30,23)],13,11),
            7: ([(20,24),(9,23),(9,11),(13,13),(21,18),(30,16),(37,11),(35,21),(30,26)],12,9),
        }
        wing,x,y=profiles[number]
        wing=[(u,v+flap if v<20 else v) for u,v in wing]
        poly(d,dark,wing,INK)
        for j in range(4):
            line(d,mid,[(17+j*4,21),(12+j*6,15+flap),(10+j*7,12+flap)],2)
        poly(d,mid,[(x,y+7),(x+7,y+6),(x+13,y+11),(x+21,y+15),(x+24,y+20),
                     (x+14,y+21),(x+12,y+18),(x+4,y+21),(x-3,y+16),(x-4,y+12)],INK)
        poly(d,light,[(x-3,y+12),(x+1,y+8),(x+6,y+8),(x+9,y+12),(x+7,y+16),(x+1,y+18)])
        poly(d,GOLD[2],[(x-4,y+12),(x-8,y+14),(x-3,y+16)],INK)
        face(x+1,y+12)
        line(d,dark,[(x+6,y+18),(x+10,y+15),(x+15,y+17)])
        if number==4:
            d.arc((x-4,y+6,x+10,y+18),170,335,fill=shine,width=2)
        elif number==5:
            gem(d,x+7,y+17,5,4,FIRE)
        elif number==6:
            line(d,GOLD[1],[(x+21,y+18),(x+24,y+25-flap)])
            d.ellipse((x+20,y+24-flap,x+27,y+30-flap),fill=GOLD[2],outline=GOLD[0])
            d.point((x+23,y+26-flap),fill=GOLD[3])
        else:
            poly(d,GOLD[2],[(x,y+6),(x,y+1),(x+3,y-2),(x+7,y+2),(x+7,y+7)],INK)
            line(d,shine,[(x+2,y+3),(x+5,y+3)])
    elif number == 8:  # Layered vapor bell, hanging tendrils.
        for i in range(6):
            x=10+5*i
            line(d,dark,[(x,24),(x-1,30),(x+flap//2,34),(x-2,38+i%2),(x-4,40)],3)
            line(d,mid,[(x,26),(x+flap//2,33),(x-2,37)])
        poly(d,dark,[(5,25),(8,19),(9,15),(13,9),(20,7),(28,8),(33,11),(37,16),(41,22),
                     (41,25),(31,28),(21,27),(13,29),(6,27)],INK)
        poly(d,mid,[(7,22),(13,11),(20,9),(28,9),(34,13),(39,22),(29,24),(22,22),(12,26)])
        line(d,light,[(10,21),(15,14),(20,12),(26,12),(30,15),(34,18)],2)
        for x,y in [(15,22),(20,17),(26,22),(31,21)]:
            star(d,x,y,2,TEAL[2])
    elif number == 9:  # Curling shadow wrapped around an open pair of eyes.
        poly(d,dark,[(6,25),(10,15),(18,10),(24,13),(34,9+flap),(43,15+flap),(39,22),
                     (31,22),(37,26),(43,25),(37,34),(27,35),(18,38),(10,34)],INK)
        poly(d,mid,[(8,25),(13,17),(20,14),(26,16),(34,14+flap),(40,16+flap),(35,20),
                    (27,20),(25,24),(36,28),(39,28),(35,32),(25,33),(18,35),(12,32)])
        line(d,light,[(15,17),(11,22),(11,28),(15,31),(20,30)],2)
        face(13,23,ROSE[3])
        face(19,22,ROSE[2])
    elif number == 10:
        poly(d,dark,[(10,30),(15,19),(12,14),(11,8),(16,11),(20,10),(22,4+flap),(27,10),
                     (30,14),(35,9),(34,20),(36,25),(42,31),(39,36),(34,34),(31,40),
                     (25,40),(20,34),(14,38),(10,35)],INK)
        poly(d,mid,[(15,27),(18,17),(22,19),(27,17),(32,22),(34,27),(28,35),(20,34)])
        poly(d,light,[(18,17),(17,13),(21,15),(23,7+flap),(24,14),(28,15),(27,20),(22,20)])
        line(d,shine,[(22,11+flap),(22,16),(25,16)])
        face(17,23)
        face(25,22)
        gem(d,13,30,4,5,FIRE)
    elif number in (11,13):
        sweep = 1 if number==11 else -1
        for x in [14,20,26,32]:
            line(d,dark,[(x,24),(x+sweep*4,31),(x-flap//2,35),(x+sweep*5,40)],3)
            line(d,mid,[(x,26),(x+sweep*3,31),(x-flap//2+1,35)])
        poly(d,dark,[(9,22),(11,15),(17,14),(22,6),(28,8),(33,13),(38,16),
                     (39,24),(35,30),(31,28),(27,31),(23,29),(19,32),(13,29)],INK)
        poly(d,mid,[(11,22),(16,17),(21,15),(23,8),(30,13),(35,19),(34,26),(27,28),(20,26),(13,29)])
        d.arc((12,12,34,35),206,340,fill=light,width=2)
        d.arc((14,16,31,31),213,321,fill=shine,width=1)
        face(14,23)
        face(21,24)
        if number==13:
            poly(d,GOLD[2],[(25,8),(32,11),(39,15+flap),(36,19),(31,15),(28,15)])
    elif number == 12:
        poly(d,dark,[(4,24),(9,20),(18,20),(25,13),(31,9+flap),(39,9+flap),(36,17),
                     (33,22),(44,27),(42,30),(31,28),(22,31),(16,29),(9,30)],INK)
        poly(d,mid,[(8,24),(17,22),(25,15),(35,12+flap),(30,22),(39,27),(31,26),(21,29),(16,26)])
        line(d,light,[(26,24),(29,16),(34,13+flap)])
        line(d,shine,[(10,25),(16,24),(22,25)])
        gem(d,23,24,5,5,ROSE)
    elif number == 14:
        poly(d,dark,[(11,32),(12,18),(19,14),(22,3),(29,9),(34,19),(34,27),(39,34),
                     (33,39),(14,39)],INK)
        poly(d,mid,[(13,31),(16,19),(20,16),(23,5),(28,12),(31,24),(27,36),(16,36)])
        poly(d,light,[(22,11),(23,6),(25,14),(24,25),(20,33),(17,31)])
        poly(d,TEAL[1],[(31,17),(34,23),(33,31),(36,34),(31,37),(27,35),(30,25)])
        line(d,shine,[(21,17),(23,11),(22,23)])
        d.point((18+frame%4,29+frame%2),fill=ICE[3])
    elif number == 15:
        for x,y,ox,oy in [(14,14,-8,-9),(33,14,9,-9),(12,28,-9,5),(34,27,9,6)]:
            poly(d,dark,[(23,22),(x,y),(x+ox,y+oy+flap//2),(x+5,y+4),(24,28)],INK)
            line(d,light,[(x+ox,y+oy+flap//2),(x,y),(x+5,y+4)])
        poly(d,mid,[(20,21),(24,12),(29,20),(31,27),(25,43),(20,32),(17,27)],INK)
        poly(d,'#d5adc9',[(21,25),(24,18),(26,25),(25,40),(22,30)])
        gem(d,24,24,4,6,VIOLET)
    if cue:
        cx = 10 if number in (4,5,10,12) else 24
        star(d,cx,24,3+frame%3,shine)
        d.point((cx+5+frame,24),fill=light)
    return im


def shards(size, frame, hue, count=9, frames=4):
    im,d=canvas(*size)
    cx,cy=size[0]//2,size[1]//2
    rng=random.Random(size[0]*31+size[1])
    for i in range(count):
        angle=i/count*math.tau+.17
        distance = (6+rng.randint(3,10))*(frame+1)/frames
        x,y = round(cx+math.cos(angle)*distance),round(cy+math.sin(angle)*distance)
        if frame<frames-1 or i%3==0:
            star(d,x,y,max(1,4-frame*3//frames-i%3),hue[i%len(hue)])
    return im


def boss_art(index, phase, frame, attack=None):
    im,d=canvas(128 if index==1 else 160,128)
    cx=im.width//2
    flap=(0,3,5,3,-1,-4)[frame%6]
    colors = (ICE,VIOLET,ROSE)[phase-1] if index==1 else (TEAL,ROSE,ICE)[phase-1]
    dark,mid,light,shine=colors
    if index==1:
        for sign in [-1,1]:
            p=lambda x,y:(cx+sign*x,y)
            poly(d,'#302645',[p(19,48),p(31,33),p(43,31+flap),p(60,12+flap),p(58,34),
                              p(51,59),p(57,74),p(43,72),p(35,83),p(30,70),p(19,68)],INK)
            poly(d,mid,[p(21,49),p(42,31+flap),p(56,18+flap),p(53,35),p(48,58),
                        p(52,69),p(41,66),p(35,77),p(31,64),p(21,64)],INK)
            for j in range(4):
                line(d,'#c1abb6',[p(24,51+j*4),p(36,40+j*7),p(51-j*3,25+j*13+flap//2)],3)
                line(d,'#eee0c3',[p(27,50+j*4),p(34,42+j*6),p(45-j*3,33+j*11+flap//2)])
            gem(d,cx+sign*42,42+flap//2,5,7,colors)
        poly(d,'#312945',[(48,48),(61,46),(72,47),(82,62),(78,78),(83,97),(72,108),
                            (60,100),(49,111),(43,100),(47,76),(42,65)],INK)
        poly(d,'#6d5378',[(49,52),(61,48),(73,52),(78,63),(71,72),(76,94),(66,100),(59,96),(49,104),(52,74)])
        poly(d,'#aea0b2',[(48,54),(59,52),(58,61),(52,71),(45,68),(45,60)],INK)
        poly(d,'#8c829f',[(71,54),(79,59),(81,67),(73,72),(67,65)],INK)
        gem(d,63,65,9,14,colors)
        poly(d,'#867891',[(52,44),(54,33),(63,27),(73,33),(76,40),(73,50),(66,56),(57,52)],INK)
        poly(d,'#d8c4c4',[(55,43),(58,34),(63,30),(71,35),(72,43),(69,51),(62,53),(57,48)],INK)
        poly(d,'#392b46',[(57,39),(63,41),(70,38),(70,44),(65,47),(59,45)],None)
        line(d,shine,[(60,42),(64,43),(68,41)])
        for x,y in [(56,32),(71,34),(62,31)]:
            line(d,'#b5a9b4',[(x,y),(x-4,y-9),(x-5,y-12)],3)
        y=75 if attack!='charge' else 62+frame%4
        line(d,INK,[(44,65),(32,y),(18,y+7)],7)
        line(d,'#b6a6b1',[(43,65),(33,y),(19,y+7)],4)
        gem(d,14,y+8,9,7,colors)
        line(d,GOLD[2],[(19,y+8),(48,y+6),(84,y+3)],2)
    else:
        # Heavy swept wings, bent neck, horned jaw, limb jewels and long tail.
        for mirror in [False,True]:
            shift=9 if mirror else 0
            y=14+flap+(8 if mirror else 0)
            poly(d,'#302b51',[(62+shift,56),(61+shift,39),(76+shift,y+16),(99+shift,y),
                              (127+shift,y-2),(115+shift,y+16),(140+shift,y+20),(124+shift,y+26),
                              (137+shift,y+34),(114+shift,y+35),(105+shift,y+44),(82+shift,y+37)],
                 INK)
            poly(d,mid,[(67+shift,52),(67+shift,37),(98+shift,y+4),(123+shift,y),
                        (110+shift,y+18),(131+shift,y+20),(119+shift,y+26),(130+shift,y+32),
                        (111+shift,y+33),(103+shift,y+39),(83+shift,y+33)])
            for xx,yy in [(119,2),(129,22),(125,32),(103,38)]:
                line(d,dark,[(65+shift,47),(88+shift,y+22),(xx+shift,y+yy)],3)
                line(d,light,[(72+shift,43),(88+shift,y+20),(xx-5+shift,y+yy)])
        tail_y=75+flap
        poly(d,'#304763',[(47,57),(63,49),(80,55),(94,62),(106,68),(121,tail_y),(137,tail_y-6),
                           (151,tail_y-18),(151,tail_y-9),(140,tail_y+6),(123,tail_y+11),(103,tail_y+5),
                           (91,78),(84,91),(68,98),(49,87),(41,73)],INK)
        poly(d,mid,[(53,56),(65,51),(81,57),(98,65),(111,72),(126,tail_y+1),(148,tail_y-14),
                    (137,tail_y+2),(124,tail_y+8),(104,tail_y+2),(88,77),(77,85),(66,89),(49,82)])
        poly(d,dark,[(75,65),(94,67),(104,76),(102,83),(90,86),(94,98),(89,108),(81,108),
                     (84,99),(77,92),(73,82)],INK)
        line(d,light,[(83,71),(96,75),(98,80),(88,84)])
        poly(d,dark,[(59,72),(58,90),(49,103),(36,108),(31,105),(35,101),(43,99),(47,86),
                     (44,78),(49,72)],INK)
        line(d,light,[(47,93),(50,86),(47,78)])
        poly(d,mid,[(54,71),(46,76),(42,72),(34,70),(22,73),(11,69),(12,63),(20,58),
                    (21,51),(31,48),(33,38),(38,42),(41,48),(49,41),(51,49),(46,56),(57,61)],INK)
        poly(d,light,[(15,64),(25,56),(25,51),(35,49),(40,53),(44,58),(38,62),(29,62),(24,66)])
        line(d,INK,[(12,69),(21,67),(31,68),(38,64)],2)
        line(d,'#eee5c4',[(15,67),(23,65),(28,66)])
        line(d,'#8f7798',[(32,48),(29,39),(28,37)],3)
        star(d,31,56,3,'#ffe5aa')
        gem(d,72,66,13,14,colors)
        for x,y in [(58,72),(81,76),(52,82),(84,85),(101,73),(117,tail_y+1)]:
            line(d,dark,[(x-4,y+3),(x,y-2),(x+4,y)])
            d.point((x,y-1),fill=light)
    if attack:
        x=19 if index==1 else 13
        y=73 if index==1 else 66
        star(d,x,y,4+frame%4,shine)
        star(d,cx,64,4+frame%4,shine)
    return im


def stone(frame=0):
    im,d=canvas(48,48)
    poly(d,'#3c364e',[(1,5),(6,1),(41,1),(46,5),(46,41),(42,46),(5,46),(1,42)],INK)
    poly(d,'#62566d',[(4,6),(8,3),(40,3),(43,7),(43,40),(40,43),(6,43),(4,40)])
    poly(d,'#4b435c',[(10,9),(36,9),(39,14),(39,36),(33,38),(13,38),(8,33),(8,14)],INK)
    for x,y in [(6,6),(40,6),(6,40),(40,40)]:
        d.rectangle((x-1,y-1,x+1,y+1),fill=GOLD[1])
    line(d,'#99889f',[(8,7),(18,7),(18,11),(25,11),(25,7),(39,7)])
    line(d,'#86718c',[(9,39),(15,39),(15,35),(32,35),(32,39),(38,39)])
    if frame:
        gem(d,24,24,9,10,GOLD)
    else:
        d.arc((13,12,34,35),30,340,fill='#bf9d84',width=2)
        line(d,'#c1a58a',[(15,34),(33,14)],2)
        line(d,'#a48980',[(21,19),(21,28),(29,28),(29,22)],2)
    return im

def backdrop(stage, layer):
    im, d = canvas(W, H)
    rng = random.Random(50100 + stage*100 + layer)
    colors = {
        1: ['#101b32','#182737','#263b4a','#2b4853','#34545b','#263d4c','#344d5b','#456467'],
        2: ['#19182f','#29253e','#393552','#444060','#49476c','#2d304c','#3e4060','#504d76'],
    }[stage]
    if layer == 0:
        for y in range(H):
            k = y/(H-1)
            c = tuple(round(a+(b-a)*math.sin(k*math.pi/2)) for a,b in zip(
                bytes.fromhex(colors[0][1:]), bytes.fromhex(colors[2][1:])))
            d.line((0,y,W-1,y), fill=c+(255,))
        for _ in range(84):
            x,y = rng.randrange(4,W-4),rng.randrange(32,194)
            d.point((x,y), fill=colors[rng.choice([3,4,6,7])])
            if rng.randrange(10) == 0:
                star(d,x,y,1,colors[7])
        if stage == 1:
            d.ellipse((335,44,390,97), fill='#546177')
            d.ellipse((342,40,394,91), fill='#202f40')
            d.arc((338,45,386,96), 25, 181, fill='#6e727b', width=1)
        else:
            d.ellipse((303,40,369,106), fill='#514663')
            d.ellipse((309,44,372,104), fill='#292742')
            for coords in [(304,67,360,103),(321,45,371,102),(294,44,382,109)]:
                d.arc(coords, 5, 176, fill='#60536c', width=1)
        for x,y in [(29,103),(87,74),(187,116),(244,134),(404,155)]:
            for j in range(3):
                poly(d, colors[1+j%2], [(x-20,y+4*j),(x+6,y+4*j-2),(x+24,y+4*j+1),
                                       (x+40,y+4*j+1),(x+58,y+4*j+3),(x+13,y+4*j+4)])
        return im

    if stage == 1 and layer in (1,2):
        islands = [(66,157,33),(170,131,20),(302,169,47),(403,125,24)] if layer==1 else [(66,217,55),(239,204,40),(385,229,45)]
        for x,y,r in islands:
            poly(d, colors[5], [(x-r,y),(x-r+12,y-8),(x-9,y-10),(x+r-12,y-7),(x+r,y),
                               (x+r-13,y+11),(x+10,y+22),(x-3,y+30),(x-17,y+17)])
            poly(d, colors[3], [(x-r+1,y),(x-r+14,y-8),(x-1,y-10),(x+r-12,y-7),(x+r-2,y),
                               (x+12,y+4),(x-8,y+1),(x-r+13,y+5)])
            for j in range((r*2)//6):
                xx=x-r+4+j*6
                h=rng.randrange(3,11)
                poly(d, colors[6 if j%4==0 else 3], [(xx,y-3),(xx-2,y-4-h),(xx+1,y-6-h),(xx+4,y-3),
                                                      (xx+7,y-2),(xx+2,y+1)])
            for j in range(9):
                xx=x+rng.randrange(-r+10,r-9)
                yy=y+rng.randrange(1,10)
                line(d,colors[2],[(xx,yy),(xx-4,yy+6),(xx-6,yy+7)])
            if r >= 30:
                for k in [-12,14]:
                    xx = x+k
                    d.rectangle((xx,y-21,xx+5,y-4),fill=colors[2])
                    line(d,colors[6],[(xx,y-20),(xx,y-5)])
                    d.rectangle((xx-2,y-23,xx+7,y-21),fill=colors[3])
                d.arc((x-13,y-41,x+20,y-15),180,360,fill=colors[6],width=4)
                d.arc((x-15,y-43,x+23,y-13),190,350,fill=colors[3],width=2)
            if layer==2:
                for j in range(4):
                    xx=x+rng.randint(-r+10,r-10)
                    line(d, colors[3],[(xx,y+1),(xx-3,y+11),(xx-1,y+22),(xx-7,y+31)])
                    poly(d, colors[4], [(xx-2,y+12),(xx-6,y+10),(xx-6,y+13),(xx-3,y+15)])
                x_l=x+r//2
                d.line((x_l,y-11,x_l,y-2),fill=colors[6])
                d.rectangle((x_l-2,y-15,x_l+2,y-10),fill=colors[7],outline=colors[5])
    elif stage == 2 and layer == 1:
        for x,y,r in [(35,157,30),(132,140,42),(242,167,46),(358,139,36),(446,167,24)]:
            poly(d,colors[5],[(x-r,y+44),(x-r,y),(x-17,y),(x-17,y-28),(x-8,y-31),(x-4,y-47),
                              (x+2,y-34),(x+9,y-30),(x+9,y-14),(x+17,y-14),(x+17,y-23),
                              (x+23,y-28),(x+27,y-19),(x+r,y-14),(x+r,y+34),(x+7,y+49)])
            for j in range(-15,23,8):
                xx=x+j; yy=y+rng.choice([-10,0,9,13])
                d.rectangle((xx,yy,xx+2,yy+6),fill=colors[6])
                d.point((xx,yy-1),fill=colors[7])
            line(d,colors[3],[(x-r,y+15),(x-11,y+10),(x+17,y+15),(x+r,y+12)],2)
    elif stage == 2 and layer == 2:
        for x,y in [(33,222),(148,229),(263,213),(382,223)]:
            for xo in [0,39]:
                d.rectangle((x+xo,y-42,x+xo+9,y+11),fill=colors[5])
                d.rectangle((x+xo-2,y-44,x+xo+11,y-40),fill=colors[6])
                line(d,colors[6],[(x+xo+2,y-36),(x+xo+2,y+9)])
            d.arc((x-1,y-63,x+49,y-23),180,360,fill=colors[6],width=6)
            for j in range(8):
                xx=x-9+j*7
                line(d, colors[3], [(xx,y+3+j%3),(xx+5,y+3+j%3)])
            poly(d,colors[5],[(x-9,y+8),(x+61,y+8),(x+54,y+18),(x+3,y+28)])
            poly(d,colors[7],[(x+22,y-25),(x+25,y-19),(x+22,y-15),(x+19,y-19)])
    elif layer==3:
        if stage==1:
            for x in [34,146,264,420]:
                y=242+rng.randrange(8)
                poly(d, (34,59,72,175), [(x-29,y+10),(x-17,y+4),(x-15,y),(x+1,y-6),(x+12,y-5),
                                        (x+19,y+1),(x+36,y+3),(x+42,y+10),(x+33,y+15),(x-19,y+16)])
                line(d,(57,83,93,180),[(x-11,y),(x+2,y-5),(x+12,y-4),(x+19,y+2),(x+30,y+3)])
        else:
            for x,y,r in [(28,249,18),(111,256,12),(230,242,26),(339,250,18),(432,255,14)]:
                poly(d,(44,44,68,215),[(x-r,y+14),(x-r+4,y-2),(x-4,y-3),(x+2,y-15),
                                      (x+12,y-9),(x+11,y+1),(x+r,y+14)])
                poly(d,(68,70,109,185),[(x+2,y-13),(x+10,y-8),(x+5,y+10),(x-1,y+10)])
                line(d,(88,84,125,160),[(x+1,y-11),(x-5,y+1),(x-11,y+4)])
    return im


def magic(kind, frame=0):
    im,d=canvas(32,32)
    if kind in ('F','R','V','ENE','RATE'):
        colors={'F':GOLD,'R':TEAL,'V':VIOLET,'ENE':ICE,'RATE':ROSE}[kind]
        d.rounded_rectangle((4,4,27,27),radius=6,fill=colors[0],outline=INK,width=2)
        line(d,colors[1],[(7,12),(7,9),(10,7),(21,7),(24,10)])
        if kind == 'ENE':
            gem(d,16,16,6,8,colors)
        elif kind == 'RATE':
            d.ellipse((9,9,23,23),outline=colors[2],width=2)
            star(d,16,16,5,colors[3])
        elif kind == 'V':
            star(d,16,16,8,colors[2])
            line(d,colors[3],[(16,10),(16,22)])
        else:
            sign=1 if kind=='F' else -1
            poly(d,colors[3],[(16+sign*8,16),(16-sign*3,9),(16-sign*2,14),
                              (16-sign*8,16),(16-sign*2,18),(16-sign*3,23)])
    elif kind=='normal':
        d.ellipse((2,2,29,29),fill='#582846',outline=INK,width=2)
        d.ellipse((5,5,26,26),fill='#f49383',outline='#a75062',width=2)
        d.ellipse((8,7,22,21),fill='#fff1b5')
        d.point((13,10),fill='#fff9e0')
    elif kind=='rock':
        poly(d,'#74475e',[(2,14),(8,6),(18,3),(26,9),(30,16),(25,26),(17,29),(8,26),(3,21)],INK)
        poly(d,'#c98580',[(6,13),(11,8),(18,5),(24,10),(25,15),(17,17),(11,18),(6,20)])
        poly(d,'#f4b39b',[(8,13),(13,9),(18,8),(22,12),(17,13),(12,15)])
        poly(d,'#9c5b71',[(16,19),(26,16),(27,18),(24,24),(18,27),(13,24)])
        line(d,'#f9d2ac',[(9,12),(14,9),(17,9)])
    elif kind=='fire':
        poly(d,'#a23951',[(1,16),(5,10),(10,8),(17,10),(22,3),(23,10),(30,6),(27,15),
                          (30,21),(24,20),(20,27),(13,28),(6,24)],INK)
        poly(d,'#f27153',[(3,17),(7,11),(13,10),(19,13),(25,10),(22,17),(25,22),(17,25),(9,24)])
        poly(d,'#ffe198',[(5,16),(9,12),(14,13),(18,16),(15,21),(10,22),(6,20)])
        d.rectangle((8,16,11,18),fill='#fff5c8')
    elif kind=='freeze':
        gem(d,16,16,12,14,ICE)
        for pts in [[(16,5),(16,27)],[(6,13),(26,20)],[(7,20),(25,12)]]:
            line(d,'#e0faff',pts,2)
    elif kind in ('laser','bomb','pickup','hit','kill'):
        colors={'laser':FIRE,'bomb':GOLD,'pickup':TEAL,'hit':ROSE,'kill':ICE}[kind]
        return shards((32,32),frame,colors,8,6)
    else:
        family, level=kind[0], int(kind[1])
        colors={'F':GOLD,'R':TEAL,'V':VIOLET}[family]
        if family == 'V':
            poly(d,colors[0],[(1,15),(8,10),(16,7),(23,10),(30,15),(27,20),(16,25),(5,20)],INK)
            poly(d,colors[2],[(4,15),(16,10),(27,15),(16,21)])
            star(d,16,15,3+level,colors[3])
        else:
            sign = 1 if family=='F' else -1
            length=8+level*2
            poly(d,colors[0],[(16-sign*length,15),(11,9),(16+sign*(length+2),15),
                              (16+sign*length,19),(11,22)],INK)
            poly(d,colors[2],[(16-sign*length+sign*3,16),(16-sign*3,12),
                              (16+sign*length,15),(16+sign*length,17),(16-sign*3,20)])
            line(d,colors[3],[(16-sign*4,16),(16+sign*(length-1),15)],2)
    return im


def pack(output, file, groups):
    atlas=Image.new('RGBA',(1024,4096))
    x,y,height=2,2,0
    entries={}
    for key,anchor,fps,states in groups:
        entry={'anchor':anchor,'fps':fps,'states':{},'sheet':file}
        for state,images in states.items():
            coords=[]
            for im in images:
                if x+im.width+2>atlas.width:
                    x,y,height=2,y+height+4,0
                if y+im.height+2>atlas.height:
                    raise ValueError(f'{file} capacity exceeded')
                atlas.paste(im,(x,y))
                coords.append([x,y,im.width,im.height])
                x+=im.width+4
                height=max(height,im.height)
            entry['states'][state]=coords
        entries[key]=entry
    atlas.crop((0,0,1024,y+height+2)).save(output/f'{file}.png',optimize=True)
    return entries


def export_art(output, index):
    output.mkdir(parents=True,exist_ok=True)
    player_states={state:[witch(state,k) for k in range(n)] for state,n in
                   [('flight',6),('front',4),('rear',4),('vertical',4),('hit',2),('bomb',6),('freeze',2)]}
    actors=[('P001',[36,48],10,player_states)]
    for i in range(1,16):
        states={'flight':[enemy_art(i,k) for k in range(6 if i!=14 else 4)],
                'warning':[enemy_art(i,k,True) for k in range(3)],
                'death':[shards((48,48),k,ENEMY_COLORS[i-1]) for k in range(4)]}
        actors.append((f'E{i:02}',[24,24],9,states))
    actors.append(('O01',[24,24],6,{'flight':[stone()],'warning':[stone(1)]}))
    bosses=[]
    for i in [1,2]:
        states={}
        for phase in [1,2,3]:
            states[f'p{phase}']=[boss_art(i,phase,k) for k in range(6)]
            normal='fan' if phase!=2 else 'radial'
            states[f'p{phase}-{normal}']=[boss_art(i,phase,k,normal) for k in range(4)]
        special=['p2-charge','p3-radial'] if i==1 else ['p2-laser','p3-freeze']
        for tag in special:
            states[tag]=[boss_art(i,int(tag[1]),k,tag[3:]) for k in range(4)]
        w=128 if i==1 else 160
        states['death']=[shards((w,128),k,ICE if i==1 else TEAL,29,8) for k in range(8)]
        bosses.append((f'B{i:02}',[w//2,64],8,states))
    spells=[]
    for glyph in ['F1','F2','F3','R1','R2','R3','V1','V2','V3','F','R','V','ENE','RATE','normal','rock','fire','freeze','laser','bomb','pickup','hit','kill']:
        count=6 if glyph in ('laser','bomb','pickup','hit','kill') else 1
        spells.append((glyph,[16,16],15,{'flight':[magic(glyph,n) for n in range(count)]}))
    frames={}
    for file,groups in [('actors',actors),('bosses',bosses),('magic',spells)]:
        frames.update(pack(output,file,groups))
    for stage in [1,2]:
        for layer in range(4):
            backdrop(stage,layer).save(output/f'bg{stage}-{layer+1}.png', optimize=True)
    module='// Generated by scripts/art-workshop.py. Native-pixel atlas rectangles.\nexport const artFrames = '
    payload=json.dumps(frames,ensure_ascii=True,separators=(',',':'))
    index.write_text(module+payload+';\n',encoding='utf-8',newline='\n')


def contact_sheet(output):
    output.parent.mkdir(parents=True,exist_ok=True)
    sheet=Image.new('RGBA',(1180,1010),'#171c30')
    d=ImageDraw.Draw(sheet)
    d.text((25,18),'GROOOOVY WITCH!!!   /   STEP 05 ART   /   CONTACT SHEET',fill='#e5d9f2')
    for index,state in enumerate(['flight','front','rear','vertical','hit','bomb','freeze']):
        x=25+index*165
        d.text((x,51),f'P001  {state.upper()}',fill='#cbbfe1')
        sheet.alpha_composite(witch(state,2).resize((144,128),PIXEL),(x,67))
    for index in range(15):
        x,y=25+(index%8)*143,211+((index//8)*112)
        d.text((x,y),f'E{index+1:03}',fill='#cbbfe1')
        sheet.alpha_composite(enemy_art(index+1,2).resize((96,96),PIXEL),(x,y+12))
    d.text((1026,321),'O001',fill='#cbbfe1')
    sheet.alpha_composite(stone().resize((96,96),PIXEL),(1026,335))
    for i in [1,2]:
        for phase in [1,2,3]:
            x=25+((i-1)*3+phase-1)*189
            d.text((x,437),f'B{i:03}   PHASE {phase}',fill='#cbbfe1')
            sheet.alpha_composite(boss_art(i,phase,2,'fan'),(x,454))
    for j, glyph in enumerate(['F1','F2','F3','R1','R2','R3','V1','V2','V3','F','R','V','ENE','RATE','normal','rock','fire','freeze','laser','bomb','pickup','hit','kill']):
        x=23+j*49
        sheet.alpha_composite(magic(glyph,2),(x,599))
        d.text((x,637),glyph,fill='#cbbfe1')
    for stage in [1,2]:
        stack=backdrop(stage,0)
        for layer in range(1,4):
            stack=Image.alpha_composite(stack,backdrop(stage,layer))
        d.text((25+(stage-1)*570,674),f'BG{stage}   4 LAYERS',fill='#cbbfe1')
        sheet.alpha_composite(stack.resize((552,310),PIXEL),(25+(stage-1)*570,689))
    sheet.convert('RGB').save(output,optimize=True)


def pilot(out):
    out.mkdir(parents=True, exist_ok=True)
    flight = [witch('flight', n) for n in range(6)]
    field = backdrop(1,0)
    for layer in range(1,4):
        field = Image.alpha_composite(field, backdrop(1,layer))
    sheet = Image.new('RGBA',(960,630),'#171c30')
    d=ImageDraw.Draw(sheet)
    d.text((26,19),'LUMINA   /   FLIGHT 01-06',fill='#cdbfe0')
    for i, frame in enumerate(flight):
        sheet.alpha_composite(frame.resize((144,128),PIXEL),(21+i*153,34))
    d.text((26,191),'HONEY CRYSTAL / AMBER & TEAL',fill='#cdbfe0')
    for i in range(4):
        sheet.alpha_composite(honey(i).resize((96,96),PIXEL),(26+105*i,207))
    for i,kind in enumerate(['normal','rock','fire','freeze']):
        sheet.alpha_composite(magic(kind).resize((64,64),PIXEL),(515+95*i,214))
    field = field.resize((576,324), PIXEL)
    field.alpha_composite(flight[2],(111,136))
    for x,y in [(410,115),(450,135),(493,152)]:
        field.alpha_composite(honey(2),(x,y))
    sheet.alpha_composite(field,(26,306))
    d.text((626,311),'SKY GARDEN / LAYER STUDY',fill='#cdbfe0')
    sheet.alpha_composite(flight[2].resize((288,256),PIXEL),(624,335))
    sheet.convert('RGB').save(out/'g1-art.png', optimize=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pilot', type=Path)
    parser.add_argument('--output', type=Path, default=ROOT/'assets'/'art')
    parser.add_argument('--index', type=Path, default=ROOT/'data'/'asset-frames.js')
    parser.add_argument('--sheet', type=Path)
    args=parser.parse_args()
    if args.pilot:
        pilot(args.pilot)
    else:
        export_art(args.output, args.index)
        if args.sheet:
            contact_sheet(args.sheet)
