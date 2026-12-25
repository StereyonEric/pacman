// ============================================================================
// World 5 · the Depths · Midnight Trench — under the drowned temple the water has no floor
//   5-5 rivers that cross on the way down · 5-6 which light has teeth? · 5-7 a canal house
//   where every current is a one-way street · 5-8 the shadow that puts out lamps
// ============================================================================
stage('5-5', {
  name: 'The Drop-Off', theme: 'trench', power: 'tide', stack: true, fill: '#', dark: .42,
  main: [
    // — the last ledge: here the temple ends and nothing begins
    [`
############################################
############################################
############################################
######.................#####################
###.......................##################
###...........................##############
###...........................##############
###.........M....................###########
###................o.o...........###########
###..............o...............###########
###.@..T.A............o..........###########
###############wwwwwwwwwwwwwwwwww###########
#############wwwwwwwwwwwwwwwwwwwwww#########
#############wwwwwwwwwwwwowwwwwwwww#########
#############wwwwwwwwwwwwwwwwwwwwww#########
###############wwwwwwwwwwwwowwwwwww#########
####################wwwwwwwwwwwwwww#########
######################wwwwwwwwwwww##########
######################wwww,,o,wwwwww########
######################wwww,,,,wwwwww########
####################wwwwww,,,,wwwwww########
####################wwwwww,,o,wwwwww########
####################wwwwww,,,,wwww$w########
####################wwwwww,,,,wwww##########
####################wwwwww,,o,wwww##########
####################wswwww,,,,wwww##########
######################wwww,,,,wwww##########
######################wwww,,o,www###########
######################wwww,,,,www###########
######################wwwwwwwwwww###########`, { A: ['sign', { s: 'Hold Down to dive. The rivers know the way' }] }],
    // — three rivers, one above the other. What nobody holds on to ends up in the flotsam pocket (relic 1)
    [`
#####################wwwwwwwwwwwww##########
#####################wwwwwwwwwwwww##########
########wwwwwwwwwwwwwwwwwwwwwowwww##########
#####wwwww(((((((((j((((((((((wwww##########
#####wwwww(((((((((((o((o((o((wwww##########
#####wwwww(((((o((o(((((((((((wwww##########
#####wwwww((o(((((###(((((((((wwww##########
#####wwwwowwwwww########wwwwwwwwww##########
######wwwwww################################
######wwwwww################################
######wwowww################################
#####wwwwwwwwww#####wwwwwwwwwwwwww##########
#####www)o))))))))))))))))))))))ww#wwwww####
#####www))))o))o))o))x)o)x)o)x))wwwwwwwwww##
#####www))))))))))))))))))))))))wwwwwwzwww##
#####www))))))))))))))))))))))o)wwwwwwwwww##
#####wwwwwwwwwwwwwwwwwww####wwwwwwwwwTww*w##
#############################wwowww#########
#############################wwwwww#########
#############################wwwwww#########
######wwwwww######wwwwwwwwwwwwwwwwwwww######
######wwww(((((((((((((((((((((o((wwww######
####wwwwww(((o((o((o((o((o((o(((((wwww######
####wwwwww(o((((((((((((((((((((((wwww######
####wwwwwwwwwwwwwwJwwwwwwwwIwwwwwwwwww######
####wwwwow))))))))))))))))))))))))wwww######
####wwwwww))))))))))))))))))))))))wwww######
####wwwwww))))))))))))))))))))))))ww########
####wwwwowwwwwwww######wwwwwwwwwwwww########
####wwwwwwww################################
#####wwwwwww################################
#####wwwwwww################################`, { J: ['jelly', { ay: 1.4, ph: 0, sp: 1.2 }], I: ['jelly', { ay: 1.4, ph: 3.1, sp: 1.2 }], j: ['jelly', { ay: 1, ph: 0, sp: 1.2 }], x: ['fish', { rg: 0.6, sp: 14 }], z: ['fish', { rg: 1.6 }] }],
    // — the first mouth, round a corner where it can only bite the wall. Below it something very large lies across the trench
    [`
######wwwwwwwwww############################
###wwwwwwwwwwwwwwwwwwwwwwwwwwwwww###########
###wwwwwwwwwwwwwwwwwwwwwwwwwwwwww###########
###wwwwwwwwwwwwwwwwwwwwwwwwwwwwww###########
###wwwwwwwwwwwwwwwwwwwwwwwww################
###wwwwwwwwwwwwwwwwwwwwwwwww################
###wwwwwwTwwwCwwwBwwwwwwwwww################
######################wwow##################
######################wwww##################
######################wwww##################
######################wwowwwwww#############
######################wwwwwwwawww###########
######################wwwwwwwwwwo###########
######################wwow##################
######################wwww##################
####################wwwwww##################
####################wwwwow##################
####################wwwwww##################
########wwwwwwwwwwwwwwwwwwwwwwwwww##########
########wwwwwwwwwwwwwwwwwwwwwwwwww##########
########wwwwwwwwwwwwwwwwowwwwwwwwwwwwww#####
#####wwwwwwwwwwwwwwwwwwwwwowwwwwwwwwwww#####
#####wwwwwwwwwwwwwwwywwwwwwowwwwwwwwwww#####
#####wwwwwwwwwwwwwwwwwwwwwwwwowowowwwww#####
#####wwwwwwwwwswwwwwwwwwwwwwwwwwwwwwwww#####
#####w$wwwww#####wwwwwwwwwwwwwwwTwwDwww#####
############################################
############################################
############################################
############################################`, { B: ['sign', { s: 'A light that sways has teeth. Tease it, wait, pass' }], y: ['fish', { rg: 6 }], a: ['angler', { ax: 'x', d: -1, rg: 8 }], D: ['door', { to: 'w0', name: 'm0' }] }],
    // — the eight: two whirls share one waterfall. Get off the lift on the far side for relic 2, or ride it to the very top
    [`
############################################
#######wwwwwwwwwwwwwwwwwwwwwwwwwwwwww#######
#######ww))))))))))wwwwww((((((((((ww#######
####wwwwo))o))o))o)w,,,,w((((((((((wwwwwwww#
####wwwww))))))))))w,,,,w((((((((((wwwwwwww#
####wuouwwwwwwwwwwww,,o,wwwwwwwwwwwwuuuwwww#
####wuuuw########www,,,,www########wuuuwwFw#
####wuuuw########www,,,,www########wuuuw####
####wuou##########ww,,o,ww##########uuuw####
####wuuuwwwwwwww##ww,,,,ww##wwwwwwwwuuuw####
####wuuuwwwwwwww##ww,,,,ww##wwwwwwwwuuuw####
####wuouwwwwwwww##ww,,o,ww##wwwwkwwwuuuw####
####wuuu##wwEwKw##ww,,,,ww##w*wwwwwwuuuw####
####wuuuw########www,,,,www########wuuuw####
#################www,,o,www########wuuuw####
#########wwwwwwwwwww,,,,wwwwwwwwwwwwuuuw####
#########wwwwwwwwwww,,,,wwwwwwwwwwwwuuuw####
####wwwwwwww((((((((wwww))))))))))wwwwww####
####wwwwwwww(((I((((wwww)o)o)o)o)owwwwww####
####w$wwwwww((((((((wwww))))))))))wwwwww####
#######wswwwwwwwwwwww##wwwwwwwwwwwwwwwww####`, { I: ['jelly', { ay: 1.4, ph: 3.1, sp: 1.2 }], k: ['jelly', { ay: 1, ph: 0, sp: 1.6 }], E: ['door', { name: 'm1' }], K: ['check'], F: ['door', { name: 'm2', to: 'b0' }] }],
    // — the long drop: fall, be swept, fall again
    [`
#################################wwwww######
#################################,,,,w######
#################################,o,,w######
#################################,,,,w######
#################################,,,,w######
#################################,o,,w######
#################################,,,,w######
#################################,,,,w######
#################################,,o,w######
#########wwwwwwwwwwwwww####wwwwwwwwwwww#####
######wwwwwww((((((((((ww(((((((wwwwwww#####
######wwwwwww(((((((((((Jo((o((owwwwwww#####
######wwwwwww(((oI(o((o(((((((((wwwwwww#####
######wwwwwwwo((((((((((((((((((wwwwwww#####
######wwwwwwwwwww#########wwwwwwwwwwwww#####
########w,,o,w##############################
########w,,,,w##############################
########w,,,,w##############################
########w,,o,w##############################
########w,,,,w##############################
########w,,,,w##############################
########w,,o,w##############################
########w,,,,w##############################
#####wwwwwwwwwwwwwwwwwwwwwwwwwwwwwww########
#####wwwwwwwwwww))))))))))))))wwwwwwwww#####
#####wwwwwwwwwow)o))o)))))))))wwwwwwwww#####
#####wwwwwwwwwww)))))))b))o))owwwwwwwww#####
#####wwwwwwwwwww))))))))))))))wwowwwwww#####
#####wwwwwwwww#########wwwwwwwwwwwww########
############################ww,,o,,,ww######
############################ww,,,,,,ww######
############################ww,x,o,,wwww####
############################ww,,,,,,wwww####
##########################wwww,,,,o,wwww####
##########################wwww,,,,,,wwww####
##########################wwww,x,,o,wwww####
##########################ww###,,,,,ww######
##########################ww###w,,o,########
##########################ww###w,o,,########
###############################,,,,,########
############################ww,,,o,,ww######
############################wwwwwwwwww######
##################wwwwwwwwwwwwwwwwwwww######
###############wwwwwwwwwwwwwwwwwwwwwww######
###############wwwwwwwwwwwwwwwwwwwwwww######
############wwwwwwwwwwwxwowxwowowowwww######
############wwwwwwwowowwwwwwwwwwwwwwww######
############wwwwwwwwwwwwwwwwwwwwwwwwww######
############wwwwGwwTwwwwwwwswwwwwwwwww######
############################################
############################################`, { J: ['jelly', { ay: 1.4, ph: 0, sp: 1.2 }], I: ['jelly', { ay: 1.4, ph: 3.1, sp: 1.2 }], b: ['angler', { ax: 'x', d: -1, rg: 8 }], x: ['fish', { rg: 0.6, sp: 14 }] }]],
  rooms: {
    whale: { name: 'Whale Fall', dark: .4, fill: '#', main: [
    // — in through the jaws and between the ribs, or up through the eye and down the backbone at a gallop. Something still glows where the heart was
    [`
##############################################################################################
##############################################################################################
##############################################################################################
######ww############wwwwwwwwww##############wwwwwwwwwwwwwwww#########wwwwwwwwwwwwwwwwwww######
#####www############wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww######
#####www############wwwowwwwwwwwwwwwwwwowwowwowwowwwwwwwwowwfwwwwwwwwwwwwwwwwwwwwwwwwwww######
#####wwwww##########wwrwwwwowwowwowwowwwfwwwwwwwwwwwwwwwwwwwwwwogwwwgowwwwwwwwwwwwwwwwwwwwww##
##wwwwwwww#########wwwwowwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwogwowwowwwwwwwwwwwww##
##wwwwwwww############www#####wwwwwwwwwwwwwwwwwwwwwwwowwwwwwwwwwwowwwwwwwwwwwwwwwowwowwwwwww##
##wwwwwwww############wow#wwwwwwwwwwwww#############www#########wwwwwwwwwwwwwwwwwwwwwwwwwwww##
##wwwwwwwwww#######wwww####wwww########w########ww##woww########wow######wwwwwwwwwwwwwwwwwww##
##wwwwwwwwww######wwwwwoww############wwwwwwwwwwww##wwww##wwww##wwww####w######wwwwwwww####w##
##wwwwwwwwwwww###wwwwwwwwww#####wwww##wwwwwwwwwwww##woww##wwww##wwwww##www####w####ww###wwww##
##wwwwwwwwwwww###wwwwwwwwwwwwwwwwwww##wwwwwowowwww##wwww##wwww##wowww##wwwwowwww##w###wwwwww##
##wwwwwwwwwwww######wwwwwwwwwwwwwwww##wwwww##wwoww##woww##wwww##wwwww##wwowwwowwowwwwwwwwwww##
##wwwwwwwwowowwvwvwwwwowowwowowowwww##wwwow##wwwwo##wwww##wwww##wowww##wwwww##wwwwwwwwwwwwww##
##wwwwwwwwwwwwwowowowwwwwwwwwwwwwwow##wwoww##wwwww##woww##wwww##wwwww##wowww##wwwwowwwwwwwww##
##wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww##wwwww##wwywwowwwww##wwww%%wwwow##wwaww##wwwwwwowwwwwww##
##wwwwwwwwwwww^wwwwwwwwwwwwwwwwwwwxwwwowwww##wwwwwwwwwww##$T+$%%wwwwwowowwww##wwwwwwwwwwwwww##
##wwwwwwwwwwww########wwwwww####wwwwwwwwwww##wwwwwwwwwww##wwww%%wwwwwwwwwwww##wwwwwwwwwwwwww##
##wwPwwTwAwwww##################swwwwwwwwww##wwwwwwwwwww##wwww%%wwwwwwwwwwww##wwwwwwwwTwwQww##
##############################################################################################
##############################################################################################
##############################################################################################`, { P: ['door', { name: 'w0' }], Q: ['door', { name: 'w1', to: 'm1' }], A: ['sign', { s: 'Up through the eye runs a rail. Dash along the back!' }], f: ['fish', { rg: 3, sp: 30 }], g: ['fish', { rg: 0.6, sp: 14 }], x: ['fish', { rg: 1.5 }], y: ['jelly', { ay: 1.6, sp: 1.4 }], a: ['angler', { ax: 'y', rg: 6, len: 5 }], r: ['rail', { pts: [[0, 0], [10, -0.7], [22, -1], [34, -0.8], [44, 0], [54, 1.6], [62, 3]] }] }]] },
    garden: { name: 'Bubble Garden', theme: 'reef', dark: .1, fill: '#', main: [
    // — a dome of air and daylight that somebody forgot down here (relic 3)
    [`
####################################
####################################
####################################
######........................######
#####..........................#####
#####..........................#####
##.......................o........##
##.....................o..........##
##$+$.......................T..*..##
######...............o.....#########
#####...l......R....o......#########
#####.............o...........######
##...............o...r........######
##.............o.........f........##
##...........o....................##
##...............r................##
##................................##
##..........r.....................##
##........o.......................##
##...T............................##
#########..o......................##
#########wwwwwwwwwwwwwwwwwwwwwwwww##
#######wwwwwowwwwwwwwwwwwwwwwwwwww##
#######wwwwwwwwwwwwwwwwwwwwwwwwwww##
##wwwwwwwwwwowwwwwwwwwww####wwwwww##
##wwwwwwwwwwwwwwwwwwwwxwwwwwwwwwww##
##wwwwwwwwwwowwwwwwwwwwwwwwwwwwwww##
##wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww##
##wwwwwwwwwwowwwwwwwrwwwwwwwwwwwww##
##wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww##
##wwwwwwwwwwrwwwwwwwwwwwwwwwwwwwww##
##wwwwwwwwwwwwwwwwwwwwwwwwJwwwwwww##
##wwwwwwwwwwwwwwwwwwwwwwwwww########
##wwwwwwwwww########wwwwwwww########
##wwPwwTwAww########wwwwwwww########
####################################
####################################
####################################`, { P: ['door', { name: 'b0', to: 'm2' }], A: ['sign', { s: 'Sink onto a float. Hold Jump: higher!' }], R: ['balloon', { dx: 1.5, per: 4 }], l: ['balloon'], J: ['jelly', { ay: 2 }], x: ['fish', { rg: 5 }], f: ['flit', { ax: 1.2, ay: 0.4 }] }]] },
  },
});

stage('5-6', {
  name: "Angler's Dark", theme: 'trench', power: 'plasma', fill: '#', dark: .78, secretTo: '7-5',
  main: [
    // — rest
    [`
##########################################################################################################################################################################################################################################################
#############################################################################################################################wwww#########################################################################################################################
#######################################################################################################################wwwwwwwwwwwwwwwwwwwwwwwwww###########################################################################################..........####
#######################################################################################################################wwwTwwwwwwwwww$www$wwwwSww#########################################################################################..............##
#############################################################################################################################&&&&#########################################################################################################..............##
#############################################################################################################################&&&&#########################################################################################################..............##
##################################################w####################################################################wwwwwwwwwwwww##########################################wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww###..............##
###########################################wwwwwwwwwwwwwww#######################################################wwwwwwwwwwwwwwwwwwwwwwwww####################################wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww###........T..G..##
########################################wwwwwwwwwwwwwwwowwwww#################################################wwwwwwwwwwwwwwwwwwwwwwwwwwwwwww#################################wwwwwwwwwowwowwwowwowwowwowwowwowwowwowwowwowwowwowwowwow####wwwww##########
######################################wwwwwwwowwwwwwwwwwwowowww############################################wwwowwwwwwwwwwwwwwww#####wwwwwwwwwwww##############################wwowowwowwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww####wwoww##########
#####################################wwwwwwwowwwwwLwwwwwwwwwwwww#########..........##########wwwww#######wwwwowwwdwwwwwwwwwwwww#####wwwwwwwwwwwwww############################wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww####wwwww##########
###################################wbwwwwwowwwwwwwwwwwwwwwwwwwwbww####.................####wwwwwwwwwwwwwwwwwoww#####owwwwwwwwwwwwwwwwwwwwwwwwwwwwwww##########################wwwww####www#wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww4wwwoww##########
######################################wwwwwwwwwwwwwwwwwwwwwwww########.................####wwwwwwwwwwwwwwwowww#######wowwwwwwwwwwwwwwwwwwwwwwwwqwwwww###################wwwwwwwwoww####www#####wwwwwwwwwwwwwwVwwwwwwwwwwwwwwwwwwwwwwwwwww4wwwwww##########
######################################wwwowwwwwwwwwwwwwwwwwwww########.................####wwwwwwwwwwwwwowwww#########wwowwwwwwwwwOwwwwwwwwwwwwwwwwwwwww3wwwwwwwwwwwwww#wfwwwwwwwww####www#####wwVwwwwwwwwwwwwwwwwwwwwwwwVwwwwwwwwwwwwwow4wowoww##########
#####.........###################wwwwwwwwwwwwwwww###wwwwwwwwwwwwwwww##.................####wwwwwwwwwwwwwwwwwww#######wwwwowwwwwwwwwwwwwwwwwwwwwwwwwwwwww3wwwwwwwwwwwwww#wwwwwwwwwww####wgw#####wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwVwwwwwwwww4wwwwww##########
##..............#################wwwwwwwwowwwww#######wwwwwwwwwwwwww##.........C..T.D..####wwwwwwwwwwwwwwwwwwww#####wwwwwwwwwwwwwwwwowowwwwwwwwwwwwwwwww3wwwwwwwwwwwoww#######wwoww####www#####wwwwwwwwpwwww###wwwwpwwwwwwwwwwwwwwwwwwwww4wwwwww##########
##...................############wwwwwwwwwwwww#########wwwwowwwwwwww2wwwwwww###############wwEwwKwwwwwwwwwwwwwwwwwwwwwwwwwwdwwwwowowwwwwwdwwwwwwwwwwowww3wwwwwwwwwwwwww#######wwwww############w###www###www###www###www###wwwwwwwwwwpwww4wwwwww##########
##...................###########wwwwwwwwwwwwww#########wwwwqwowowwww2wwwwwww#############################wwwwwwwwwwwwwwww######wwwwww#######wwwwowowwwww3wwwwwwwwwwwwww#######wwoww############w###www###www###www###www###www###www######################
##...................############wwwwwwwwwwwww#########wwwwwwwwwwoww2wwwwwww#############################wwwwwwwwwwwwwwww######wwwww#########wwowwwwwwww3wwwwwwwwwwwowwwwwwww#wwwww########wwwww###www###www###www###www###www###www######################
##.........M.........############wwwwwwwwwww#############wwwwwwwwwww2wwwwwww########################wwwwwwwwwwwwwwwwwww##########ww###########wwwwwwwww##wwTwCwwwwwwwwwwewwww#wwwww########wwwww###www###www###www###www###www###www######################
##...............o...############wwwwwwwwwww#############wwwwwwwwwww2wwwwwww########################wwwwwwwwwwwwwwwwwww##########www#########wowwwwwwww###########wwowwwwwww*#wwoww########wwwww###www###www###www###www###www###www######################
##...................#############wwwwwwwwwwwwwww###wwwwwwwwwwwwwww##wwwwwww#########################wwwwwwwwwwwwwwwwwwww######wwwwww#######owwwwwwwww############wwwww#######wwwww########wwwww###$ww###www###www###www###sww###www######################
##..@..T.........o...##########wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww###################################wwwwwJwwwwwwwwwwwww######wwwwwwwwwwwwwwowwwwRww#############wwwww#######wwoww#######################################################################
###############wwwwww##########wwwwwwwowowowwwwwwwwwwwwwwwwwwwwwww#####################################wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwoowwwwwww##############wwoww#######wwwww#######################################################################
#############wwwwwoww###wwww##wwwwwwwwwwwwwwowowwwwwwwwwwwwwwwwwww#######################################wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwowwwwwww################wwwww#######wwwww#######################################################################
#############wwwwwwwwwwwwwwww1wwwwwwowwwwwwwwwwwwwwwwwwwwwwwwwwwww#########################################wwwwwwwwwwwNwwwwwwwwwwwwwwwwwowwwwwww##################wwowwwwwwwwwwwoww#######################################################################
#############wwwwwowwwwwwwwww1wwwwwowww#wxwwwwwwwwwbwwwwwwwwwwwwwwwww#########################################wwwwwwwwwwwwwwwwwwwwwwdwwwwwwww#####################wwwwwwwwwwwwwwwww#######################################################################
#############wwwwwwwwwwwwwwww1wwwwwwwww####wwww########wwwwwwwwwwwwww########################################wwwwwwwwwwwwwwwwwwww#######ww########################wwwowwowowwowowww#######################################################################
#############wwwwwwwwwwwwwwww1wwwwwwwww#####################wwwTwww*w########################################wwQwwww###wwwwwwwwww#################################wwwwwwwwwwwwwwww########################################################################
###############wwwAwwwwawwwww1wwwwBwwww###########################################################################################################################wwwwwwwswwwwwwww########################################################################
##########################################################################################################################################################################################################################################################
##########################################################################################################################################################################################################################################################
##########################################################################################################################################################################################################################################################
##########################################################################################################################################################################################################################################################`, { '1': ['bars', { g: 0 }], '2': ['bars', { g: 1 }], '3': ['bars', { g: 2 }], '4': ['bars', { g: 4 }], A: ['sign', { s: 'Dash through a still light to wake it' }], B: ['sign', { s: 'Still light: a pod. Swaying light: a mouth!' }], a: ['brazier', { g: 0 }], b: ['brazier', { g: 1 }], d: ['brazier', { g: 2, dur: 14 }], p: ['brazier', { g: 4 }], L: ['angler', { rg: 6, d: -1 }], N: ['angler', { rg: 7, d: 1, warn: 0.6, rest: 0.9 }], O: ['angler', { rg: 5.5, d: -1, warn: 0.6 }], R: ['angler', { rg: 7, d: -1, warn: 0.6, rest: 0.9 }], V: ['angler', { rg: 5.6, len: 6, d: -1, warn: 0.55, rest: 0.9 }], e: ['angler', { ax: 'x', d: -1, rg: 8 }], f: ['angler', { ax: 'x', d: 1, rg: 8 }], g: ['angler', { ax: 'y', rg: 9, warn: 0.55, rest: 0.9 }], x: ['fish', { rg: 4 }], q: ['jelly', { ay: 2, sp: 1.1 }], J: ['jelly', { ay: 2.4, sp: 1.1 }], D: ['door', { name: 'm0', to: 'h0' }], E: ['door', { name: 'm1' }], K: ['check'], Q: ['door', { name: 'm2', to: 's0' }] }]],
  rooms: {
    hall: { name: 'Lure Hall', dark: .78, fill: '#', main: [
    // — an alcove above, an alcove below, a light in every one. Which way does it hang?
    [`
##############################################################################
##############################################################################
##############################################################################
###################w$www##wwwww########wwwww##w$www######wwwww################
###################wwvww##wwHww########wwvww##wwvww######wwHww################
###################wwwww##w###w########wwwww##wwwww######w###w################
###################wwwww##wwwww########wwwww##wwwww######wwwww################
##wwwwwwww#########wwwww##wwwww########wwwww##wwwww######wwwww################
##wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww4wwwwwwwww##
##wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww4wwwwwwwww##
##wwwwwwwwwowwwwwowwwwwwowwwwwwowwwwwowwwwwwowwwwwowwwwwowwwwwwoww4wwwwwwwww##
##wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww4wwwwwwwww##
##wwPwwTwAwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww4wwwTwwQww##
############wwoww###############wwwww##wwoww#######wwwww#wwwww################
############wwwww###############wwwww##wwwww#######wwwww#wwwww################
############wwoww###############wwwww##wwoww#######wwwww#wwwww################
############wwwww###############wwVww##wwwww#######wwVww#wwVww################
############wwhww###############www$w##wwhww#######wwwww#wwwww################
##############################################################################
##############################################################################
##############################################################################`, { '4': ['bars', { g: 3 }], P: ['door', { name: 'h0' }], Q: ['door', { name: 'h1', to: 'm1' }], A: ['sign', { s: 'Never linger where a light stops swaying' }], h: ['brazier', { g: 3 }], H: ['brazier', { g: 3 }], v: ['angler', { ax: 'y', rg: 9 }], V: ['angler', { ax: 'y', rg: 9, warn: 0.5, rest: 0.8 }] }]] },
    squid: { name: 'Glass Squid Grotto', theme: 'geode', dark: .3, fill: '#', main: [
    // — a dance with a gap in it, and the gap travels (relic 3)
    [`
##########################################################################
##########################################################################
##########################################################################
########wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww##################
########wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww##################
########wwwwwwwwBwwCwwDwwwEwwFwwwGwwHwwIwwwJwwKwwwLwwNww##################
########wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww##################
########wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww##################
########wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww##################
########wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww##################
########wwwwwwowwowwowwowwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww##
##wwwwwwwwwwwwwwwwwwwwwwwwowwowwowwowwowwowwowwwwwwwwwwwwwwwwwwMwwwwwwww##
##wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwowwowwowwowwwwwwwwwwwwwww##
##wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww##
##wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwTwwwQwww*w##
##wwwwwwwwwwwwwwBwwCwwDwwwEwwFwwwGwwHwwIwwwJwwKwwwLwwNwwww################
##wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww################
##wwPwwTwwAwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww################
##########################################################################
##########################################################################
##########################################################################`, { P: ['door', { name: 's0', to: 'm2' }], Q: ['door', { name: 's1', to: 'm2' }], A: ['sign', { s: 'The gap swims to the right. Swim with it!' }], B: ['jelly', { ay: 2, sp: 1.2, ph: 0 }], C: ['jelly', { ay: 2, sp: 1.2, ph: -0.95 }], D: ['jelly', { ay: 2, sp: 1.2, ph: -1.9 }], E: ['jelly', { ay: 2, sp: 1.2, ph: -2.85 }], F: ['jelly', { ay: 2, sp: 1.2, ph: -3.8 }], G: ['jelly', { ay: 2, sp: 1.2, ph: -4.75 }], H: ['jelly', { ay: 2, sp: 1.2, ph: -5.7 }], I: ['jelly', { ay: 2, sp: 1.2, ph: -6.65 }], J: ['jelly', { ay: 2, sp: 1.2, ph: -7.6 }], K: ['jelly', { ay: 2, sp: 1.2, ph: -8.55 }], L: ['jelly', { ay: 2, sp: 1.2, ph: -9.5 }], N: ['jelly', { ay: 2, sp: 1.2, ph: -10.45 }] }]] },
  },
});

stage('5-7', {
  name: 'The Drowned Locks', theme: 'trench', power: 'frost', fill: '#', dark: .34,
  main: [
    // — rest
    [`
########################################################################################################################################################################################################################
########################################################################################################################################################################################################################
########################################################################################################################################################################################################################
#######################################################################################################....................................#############################################################################
####################################################################################################..............................................######################################################################
###############################################..................................#####.........#####.................................o............######################################################################
###############################################..................................#####.........#####...............................o......T..D....######################################################################
###############################################..................................#####.........#####...................................#################################################################################
#####........................####.....#####......................................#####.........#####...................................#########################.#######################################################
##....................................#####......................................#####.........#####...........................W..................########........######################################################
##......................................U.........o...........f....................U...........#####............o..................................U..U..U.........#####################################################
##......................................U...........o..............................U...........#####...............................................U..U..U..........####################################################
##............................uuu.......U..............o...........................U...........#####uuu...........o................................U..U..U...........###################################################
##............................uuu...T...U....B..uuu......o.................uuu..T..U...C...P...#####uuu..T.Q...CL..........................uuu.....U..U..U...>........##################################################
##..................M.........uou###############uuu........................uuu######################uuu###########..o......................uuu##################\\..o...#################################################
##............o...............uuu###############wwwwwwwwwwwowwwwwwwwwwwwwwwwww######################uuu###########wwwwwwwwwwwwwwwwwwwwwwwwwuuu###################\\......################################################
##............................uuu###############uuuwwwwwwwwwwwwwwwwwwwwwwwwuuu######################uuu###########wwwwwwwwwwwwwwwwwwwwwwwwwuuu####################\\..o...###############################################
##..@..T.A......o.............uuu###############uuuwwwwwwwwwowwwwwwwwwwwwwwuuu######################uuu###########wwowwwwwwwwwwowwwwwwwwwwwuuu#####################\\......##############################################
#############.................uou###############uuuwwwwwwwwwwwwwwwwwwwwwwwwuuu######################uuu###########wwwwwwwxwwwwwwwwwwwwwwwwwuuu######################\\..o...#############################################
#############wwwwwwwwwwwwwwwwwwww###############uuuwwwwwwwwwwowwwwwwwwwwwwwuuu######################wwu###########wwwwwwwwwwwwwwwwwwwwwwwwwwww#######################\\......############################################
#############wwwwowwwwwwwwwwwwuuu###############uuuwwwwwJwwwwwwwwwwwwIwwwwwuuu###################wwwwuuwwwwwwwwww(wwowwwwwwwwwwowwwwwwwwwwwuuu########################\\..o...###########################################
#############wwwwwwwwwwwwwwwwwuuu###############uuuwwwwwwwwwwwwwwwwwwwwwwwwuuu################wwwwwwuuuww(((((((((wwwwwwwwwwwwwwwwwwwwywwwwuuu#########################\\......##########################################
#############wwwwwwwwwwwwwwwwwuou###############uuuwwwwwwwwwwowwwwwwwwwwwwwuuu################wawwwwuuuwwn((((((o(wowwwwwwwwwwwwwwwwwwwwwwwuuu##########################\\..o...###########......................########
#############wwwwowwwwwwxwwwwwuuu###############uuuwwwwwwwwwwwwwwwwwwwwwwwwuuu################wwwwwwuuuww(((((((((wwwwwwwwwwwwwowwwwwwwwwwwuuu###########################\\........................................######
#############wwwwwwwwwwwwwwwwwuuu###############uuuwwwwwwwwwwwowwwwwwwwwwwwuuu###################wwwuuuww(((((((((wwwwwwwwwwwwwwwwwwwwwwwwwuuu############################\\..o................o.o.................######
#############wwwwwwwwwwwwwwwwwuuu###############uuuwwwwwwwwww,,,wwwwwwwwwwwuuu####################################wwwwwwwwwwwwwwwwwwwwwwwwwuuu#############################\\................o.....o...............######
#############wwwwowwwwwwwwwwwwuou###############wuu##########,,,w##########wuu####################################wwwwwwwwwwwwwowwwwwwwwwwwuuu##############################\\.............o.........o.............######
#############www,,,wwwwwwwwwwwuuu###############wuu##########,,,w##########wuu####################################wwEwwwwwwwww,,,wwwwwswwwwuuu###############################\\..........o.............o...........######
################,,,w##########wuu###############wuu##########,,,w##########wuu################################################,,,w#########wuu################################\\...................................######
################,o,w##########wuu###############wuu##########,,,w##########wuu################################################,,,w#########wuu#################################\\..>..>...................T..G.....######
################,,,w##########wou###############wuu##########,o,w##########wuu################################################,,,w#########wuu#############################################.........####################
################,,,w##########wuu###############uuuwwwwwwwwwwwwwwwwwwwwwwwwuuu################################################,,,w#########wuu#############################################wwwwwwwww####################
################,o,w##########wuu###############uuu(((((((((wwwwww)))))))))uuu################################################,,,w#########wuu#############################################wwwwwwwww####################
################,,,w##########wuu###############uuu(*((((Z((wwwwww))S)))n))uuu####################################wwwww(wwwww(wwwwwwwwwwwwwuuu#############################################wwwwwwwww####################
##############wwwwwwwwwwwwwwwwuou###############uuu(((((((((wwwwww)))))))))uuu####################################wwwwwz((((j(wwwwwwwwwwwwwuuu#############################################wwwwwwwww####################
##############wwwww)))))))))))uuu#################################################################################wwwww(((((((wwwwwwwwwwwwwuuu#############################################wwwwwwwww####################
##############wwwww)))))))n)))uuu#################################################################################wwwwww################wwwuuu#############################################wwwwwwwww####################
##############wwwww)))))))))))uuu#################################################################################wwwwwwwwwwwwwwwwwwwww)))wuuu##########################################################################
##################################################################################################################wwnwww))))))))k)))))z)))wuuu##########################################################################
##################################################################################################################wwwwww))))))))))))))))))wuuu##########################################################################
########################################################################################################################################################################################################################
########################################################################################################################################################################################################################`, { A: ['sign', { s: 'Currents are one-way streets here. Take one' }], B: ['sign', { s: 'One drain, two ends' }], L: ['sign', { s: 'Three locks, three keys, three currents. Any order' }], J: ['jelly', { ay: 2.2, ph: 0, sp: 1.2 }], I: ['jelly', { ay: 2.2, ph: 3.1, sp: 1.2 }], j: ['jelly', { ay: 1, sp: 1.7, ph: 0 }], z: ['jelly', { ay: 0.9, sp: 1.7, ph: 3.1 }], S: ['jelly', { ay: 0.9, sp: 1.5, ph: 0 }], Z: ['jelly', { ay: 0.9, sp: 1.8, ph: 1.5 }], k: ['fish', { rg: 5 }], x: ['fish', { rg: 4 }], y: ['angler', { rg: 5, d: -1 }], a: ['angler', { ax: 'x', d: 1, rg: 9, len: 9, warn: 0.6 }], f: ['flit', { ax: 1, ay: 0.4 }], P: ['pipe', { name: 'm0', to: 's0' }], Q: ['pipe', { name: 'm1' }], D: ['door', { name: 'm2', to: 'c0' }], E: ['door', { name: 'm3' }], W: ['gear', { r: 4, n: 4, sp: 0.7, pw: 3 }] }]],
  rooms: {
    sluice: { name: 'The Sluice', dark: .3, fill: '#', main: [
    // — down the flume, over the posts and under the beams
    [`
##################################################################################################
##################################################################################################
##################################################################################################
##....................###...........##############################################################
##....................###...........##############################################################
##............o.o.....###...o.o.o.......##########################################################
##...........o...o....###....s...o......################........##################################
##..P..T...o...##..o..###....##.........################......*.##################################
##########w))))##w))))###w)))##))))owww#################........##################################
##########w))))##w)))))))))))##))))wo,w#######............===....###.....#########################
##########wwwww##wwwwowowowww##wwwww,,w#######...................###.....#########################
###################################wo,w#######....o.o===.........###........######################
###################################w,,w#######...................###.....o..######################
###################################w,,w#######....##.............###........######################
###################################w,,w))))###w)))##w))))))))))))###)))wwo########################
###################################w,,w)))))))))))##)))))))))))))))))))w,,##.....o.......U.......#
###################################wwwwwwwowowoKww##wwwkwwwwwwwwowowowww,o##...o.........U.......#
#######################################################################w,,##..on...o.....U.......#
#######################################################################w,o##o..##...o....U..Q....#
#######################################################################w,,##...##.......##########
#######################################################################w,,w))))##))))))w##########
#######################################################################w,,w))))##))))))w##########
#######################################################################wwwwKwww##wwwkwww##########
##################################################################################################
##################################################################################################
##################################################################################################`, { P: ['pipe', { name: 's0' }], Q: ['pipe', { name: 's1', to: 'm1' }], K: ['skipper', { hgt: 4, per: 2.8 }], k: ['skipper', { hgt: 4, per: 2.8, ph: 1.4 }] }]] },
    cabin: { name: "Lockmaster's Cabin", theme: 'cellar', dark: .3, fill: '#', main: [
    // — nobody home
    [`
####################################################
####################################################
####################################################
#####..........V.............#######################
##..........................................########
##..........................................########
##.....................o....................########
##..............................o...........########
##......o.o.o.o.........g..n......o.........########
##................#############..====.......########
##....====...................##.............########
##............===............##......o......########
##........o..................##.............########
##...........................##......o......########
##.......====................##.............########
##...........................##......o......&&...###
##...........................##.............&&...###
##..P..T...A........j........##......o...T.o&&o.*###
##################################wwwwwww###########
##################################wwwowww###########
##################################wwwwwww###########
##################################wwwQwww###########
####################################################
####################################################
####################################################`, { P: ['door', { name: 'c0' }], Q: ['door', { name: 'c1', to: 'm3' }], A: ['sign', { s: 'Gone fishing. Mind the clock' }], V: ['pendulum', { len: 5, am: 0.8, sp: 1.6 }], g: ['grub', { edge: 1 }] }]] },
  },
});

stage('5-8', {
  name: "Lady Lumen's Shadow", theme: 'trench', power: 'plasma', fill: '#', dark: .5, boss: 'bossLumen2',
  main: [
    // — her nave and the wheel of tides: every lamp in here is only waiting to go out
    [`
############################################################################################################
############################################################################################################
############################################################################################################
#####....................................###################################################################
##........................................##################################################################
##.............................................#########wwwwwwwwwwwwwwwwwwwwwwwwww##########################
##.............................................#########wwwww)))))))))))))))wwwwww##########################
##.............................................######wwwwwwww))))o))))))Ko))wwwwwwwww#######################
##............o................................######wwwwwwwo)o)))))))))))))ow,,,wwww#######################
##..@..T.A.................................T.*.######wwwwuuuwwwwwwwwwcwwwwwwww,o,wwww#######################
##############..o.........................###########wwwwuuoww##############ww,,,wwww#####..............####
##############wwwwwwwwwwwwwwwwwwwwwwwwwwww###########wwwwuuuw################w,,,wwww##.....................
##############wwwowwwwwwwwwwwwwwwwwwwwwwww###########wwwwuouw###wwwwwwwww####w,o,wwww##.....................
#############wwwwwwwwwwwwowwwwwowwwwwwwwww###########wcwwuuuw###wwwbwwwwwwwwww,,,wwww##.....................
#############wwwwowwwwwowwwwawwwwowIwwwwww##############wuuuw###wwwwwwwwwwwwww,,,wwcw##............o........
#############wwwwwwwwJwww#######wwwwwwwwww###########wwwwuuuw###wwwwwwwwwwwwww,o,w#####......C..F...........
#############wwwwwwwwwwww#######wwwowwwwww###########wwwwuuuw###w*wwwwwww####w,,,wwww###wwow######\\..o......
#############wwwwwowwwoww#######wwwwwwwwww###########wwwwuuuww###############w,,,wwww###wwww#######\\........
#############wwwwwwwwwwww#######wwwwwwwaww###########wwwwuuuww##############ww,x,wwww###wwww########\\.o.....
#############wwwwwowwoww#########www#################wwwwwwwwwwwwwwwwwwwwwwwwowwwwwwww2wwoww#########\\......
#############wwwwwwwwwww#########wwwwwwwwwww1wwwww###wwwwwwwwo((((((((((((((wwwwwwwwww2wwwww##########\\.o...
##############wwwwwwwwww#########wxwwwwwwwww1wwwww###wwwwwwwww(Ko(o(((((((k(wwwwwwwwww2wwoww###########\\....
##############wwwwawwwww#########wwwwwwwwwww1wwDww###wEwTwCwwwwwwwwwwcwwwwwwwwwwwwwwww2wwwww############\\BT.
############################################################################################################
############################################################################################################
############################################################################################################`, { '1': ['bars', { g: 1 }], '2': ['bars', { g: 2 }], A: ['sign', { s: 'These lamps go out again. Light all in one breath' }], B: ['sign', { s: 'She hates burning lamps. Light them all at once!' }], a: ['brazier', { g: 1, dur: 12 }], c: ['brazier', { g: 2, dur: 12 }], J: ['jelly', { ay: 2, sp: 1.2 }], I: ['jelly', { ay: 1.6, ph: 3.1, sp: 1.2 }], x: ['fish', { rg: 1.6 }], b: ['angler', { rg: 7, d: 1, warn: 0.6 }], K: ['jelly', { ay: 1.3, ph: 0, sp: 1.7 }], k: ['jelly', { ay: 1.2, ph: 2.4, sp: 1.7 }], D: ['door', { name: 'm0', to: 'u0' }], E: ['door', { name: 'm1' }], F: ['door', { name: 'm2', to: 'r0' }] }],
    ARENAS.bossLumen2],
  rooms: {
    unlit: { name: 'The Unlit Stair', dark: .84, fill: '#', main: [
    // — nobody ever burned a lamp here. The coins know the way
    [`
########################################
########################################
########################################
##wwwwwwwwwwwwwwwwwww###################
##wwwwwwwwwwwwwwwwwww###################
##wwwwwwwwwwwwwwwwwww###################
##wwwwwowwowowwowowww###################
##wwwwwwwwwwwwwwwwwww###################
##wwPwwwwwwwwwwwwwwww###################
################wwoww###################
################wwwwwwwwwwwwwwwwwwwww###
################wwwowowwowwwxwwwwwwww###
################wwwwwwwwwwowwowowwoww###
#############wwwwwwwwwwwwwwwwwwwwwwww###
#############wawwwwwwwwwwswwwwwwwwwww###
#################################woww###
#################################wwww###
#################################wwow###
######wwwwwwwwwwwwwwwwwwwwwwwwwwwwwww###
######wwwwwwwwwwwwwwwwwwwwwwwwwwwwwww###
######wwwowwowowwowwowowwowowwJwwowow###
######wwwwwwwwwwwwwwwwwwwwwwwwwwwwwww###
######wwwowwwwwwwwwwwwwwwwwwwwwwwwwww###
######wwwww###########www###############
######wwwww###########wbw###############
######wwowwwwwwwwwwwwwwwwwwwwwwwwwwwww##
######wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww##
######wwwowowwowowwocwowowwowowwowwwww##
######wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww##
######wwwwwwwwwwwwwwwwwwwwswwwwwwwwQww##
########################################
########################################`, { P: ['door', { name: 'u0' }], Q: ['door', { name: 'u1', to: 'm1' }], a: ['angler', { ax: 'x', d: 1, rg: 7 }], b: ['angler', { ax: 'y', rg: 6 }], c: ['angler', { ax: 'x', d: -1, rg: 7 }], x: ['fish', { rg: 4 }], J: ['jelly', { ay: 1.3, sp: 1.2 }] }]] },
    before: { name: 'The Room She Remembers', theme: 'reef', dark: 0, fill: '#', main: [
    // — the same nave, long ago (relic 3)
    [`
##################################################
##################################################
##################################################
#####....................................#########
##........................................########
##........................................1....###
##.........5..............................1....###
##........................................1....###
##.............o.o........................1....###
##..P..T.A.........o......................1..*.###
##############......o.....................########
##############wwwwwwwwwwwwwwwwwwwwwwwwwwww########
##############wwwwwwwwwwwwwwowowwwwwwwwwww########
##############wwowwwwwwwowowwwwwowwwwwwwww########
##############wwwwowwwwwwwwwaw+wwwwwwwwwww########
##############wwwwwwwwwww#######wwowwwwwww########
##############wwwwwowwwww#######wwwwwwwaww########
##############wwwwwwwowww#######wwow##############
##############wwwwwwwwwww#######wwwwwwwwww########
##############wwwwwwwwwww#######wwwwwwwwww########
##############wwwwawwTwww#######wwwTwwawww########
##################################################
##################################################
##################################################`, { '1': ['bars', { g: 3 }], P: ['door', { name: 'r0', to: 'm2' }], A: ['sign', { s: 'Lumen loved every light in this room' }], a: ['brazier', { g: 3 }] }]] },
  },
});
