const entry=(name,latin,tag,copy,next)=>({name,latin,tag,copy,next});
export const units = {
  legion:entry('Legion','Legio','10 cohorts · 4,800 modeled','Our model shows ten cohorts across three lines, with four in front, three in the middle, and three at the rear. Caesar describes using a three-line deployment in Gaul. Select a cohort in the field to inspect it.','cohort'),
  cohort:entry('Cohort','Cohors','6 centuries · 480 modeled','The cohort was a major unit in Caesar’s army. Look for the six blocks of soldiers in this example. Three pairs represent the conventional grouping of the centuries into maniples.','maniple'),
  maniple:entry('Maniple','Manipulus','2 centuries · 160 modeled','The maniple was central to the earlier army described by Polybius, who gives each maniple two centurions. Caesar still uses the term at the battle of the Sabis. This view models two late Republican centuries as a pair.','century'),
  century:entry('Century','Centuria','10 tent groups · 80 modeled','A centurion led a century. The number eighty is a conventional estimate for a full-strength century in this model. Actual numbers varied. The gaps here show the smaller groups that shared a tent.','tent'),
  tent:entry('Tent group','Contubernium','8 soldiers modeled','A contubernium was a small group that shared a tent and the work of camp life. This example shows the eight tentmates together for comparison with the larger units.','soldier'),
  soldier:entry('Legionary','Legionarius','Late Republic · c. 50 BC','Rotate the model to see how the equipment sits on the body. Select a label for a close-up of that piece. Clothing, colors, and equipment details varied.','helmet')
};
export const kit = {
  helmet:entry('Helmet','Galea','Head protection','This bronze Montefortino-style helmet has a rounded bowl, a projecting neck guard, and hinged cheekpieces. Rotate it to see the neck guard from behind.'),
  mail:entry('Mail shirt','Lorica hamata','Body protection','Interlinked metal rings make a flexible shirt. Zoom in to see the individually modeled rings across the torso, and rotate the shirt to see the reinforced shoulders.'),
  shield:entry('Shield','Scutum','Body protection','This reconstruction uses a curved oval shield with a wooden spine and a central metal boss. Rotate it to see both the convex face and the inside. The paint is illustrative.'),
  sword:entry('Sword','Gladius','Sidearm','The legionary carries a short, double-edged sword in a scabbard at the hip. In this close-up, the sword is drawn so you can see the blade and grip.'),
  segmented:entry('Segmented armor','Lorica segmentata','Early imperial comparison','Overlapping iron plates wrap around the torso. Curved plates cover the shoulders. Lorica segmentata is the modern name for this armor. Compare its rigid bands with the flexible rings of the mail shirt.'),
  tunic:entry('Tunic','Tunica','Clothing','The tunic is the cloth layer under the armor. Its short sleeves and hem are easiest to see when the legionary turns sideways.'),
  sandals:entry('Military sandals','Caligae','Footwear','Leather straps hold the foot above a thick sole. Turn this single caliga over to find the hobnails underneath. Caligae is the plural.'),
  belt:entry('Military belt','Cingulum militare','Clothing','A waist belt fastens around the tunic or armor. This example shows leather, metal plates, and a buckle.'),
  scarf:entry('Neck scarf','Focale','Clothing','A folded cloth cushions the neck where it meets the armor. Look for the overlapping folds and the short loose end.'),
  dagger:entry('Dagger','Pugio','Sidearm','The dagger is shown in its sheath. Look for the suspension rings beside the metal bands.'),
  baldric:entry('Sword strap','Balteus','Sword suspension','This leather baldric crosses the torso from shoulder to opposite hip. Follow the loop around the back to see how it carries the weight of a sword.'),
  pack:entry('Marching pack','Sarcina','Marching kit','Sarcina means a load or bundle. This illustrative arrangement shows a cloth sack and a rolled blanket on a carrying pole, the furca. Rotate it to see the crosspiece behind the bundle.'),
  pilum:entry('Javelin','Pilum','Throwing weapon','The pilum pairs a wooden shaft with a long iron shank and a small point. The join between the two materials is visible in the model.')
};
export const camp = {
  camp:entry('Marching camp','Castra','Illustrative plan · North at top in map view','The earth rampart and wooden palisade surround tent streets and a central command area. Follow the two broad roads to the gates. This model places them on the compass axes for easy navigation.','quarters'),
  hearth:entry('Cooking hearth','Focus','Daily life · preparing a meal','A pot hangs over the coals beside the tent street. Look for the serving bowls, a water jug, and two soldiers taking a meal break. Return at sunset to see the firelight on the pottery.'),
  quarters:entry('Soldiers’ tent','Tabernaculum','Tent street · troop quarters','Follow the lane from the north gate to the open leather tent. Step inside to inspect the bedding and personal gear. Use the camp clock or change seasons to revisit the same spot.'),
  crossroads:entry('Main roads','Viae','North–south and east–west','The broad east–west street represents the via principalis. The section of the north–south route in front of the command area represents the via praetoria. Look for troops moving along both routes.'),
  meadow:entry('Meadow','Pratum','Beyond the ditch','Look back toward the camp to see how the trees frame the approach to the gate. Compare the long grass here with the short, trampled patches beside the tents. Switch seasons to see how snow changes the view.','gate'),
  tower:entry('Watchtower','Turris','Camp perimeter','Lookouts occupy the four corner towers and one tower at each gate. Watch the figure on the timber platform turn above the palisade. The model uses the roofed lookout shown in the camp illustration. Caesar also describes towers along the siege lines at Alesia.'),
  gate:entry('North gate','Porta praetoria','Main entrance','The modeled main gate faces north. Two guards stand beside the gate crossing and glance along the road. Timber towers flank the entry. The orientation of a Roman camp depended on the site.'),
  rampart:entry('Earth rampart','Agger','Camp perimeter','The raised earth bank carries the wooden palisade. Together they form the fortified rampart, the vallum.'),
  ditch:entry('Ditch','Fossa','Camp perimeter','Watch the two workers lift earth from an unfinished stretch of ditch. The sloping sides meet below ground level, and a strip of earth carries the road across at each gate.'),
  ditchwood:entry('Ditch stakes','Pali in fossa','Illustrative reconstruction','Pointed wooden stakes stand in the ditch outside the wall. Their placement here is illustrative. The earth crossings remain open at the gates.'),
  stakes:entry('Palisade stakes','Valli','Camp perimeter','Each pointed wooden stake is a vallus. The row along the bank forms the camp palisade.'),
  command:entry('Command tent','Praetorium','Command area','The commander’s quarters sit at the heart of the camp, set apart from the rows of small tents.'),
  tents:entry('Tent streets','Tabernacula','Troop quarters','The leather tents shelter small groups of soldiers. In this model, separate rows open onto lanes so the occupants can reach the main streets.')
};
