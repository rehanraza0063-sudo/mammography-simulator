/* Dialogue data. h = spoken Hinglish (never shown on screen). e = English subtitle (shown on screen). */
window.MS = window.MS || {};
MS.DATA = MS.DATA || {};
MS.DATA.chars = {
  senior:{name:'Dr. Vikram Rao', title:'Senior Biomedical Engineer', trait:'Calm and safety-first mentor'},
  physicist:{name:'Dr. Meera Iyer', title:'Medical Physicist', trait:'Precise, loves analogies'},
  radiographer:{name:'Anjali Deshmukh', title:'Senior Radiographer', trait:'Cheerful, patient-focused'},
  player:{name:'You', title:'Junior Biomedical Engineer', trait:'Curious and eager'}
};
MS.DATA.avatars = [
  {label:'Aarav', gender:'m', skin:'#d99a6c', hair:'#1f1f1f', style:'short', vest:'#2563eb'},
  {label:'Ananya', gender:'f', skin:'#e3b184', hair:'#2a1a12', style:'long', vest:'#0ea5e9'},
  {label:'Kabir', gender:'m', skin:'#b97a50', hair:'#3b2417', style:'curly', vest:'#1d4ed8'},
  {label:'Diya', gender:'f', skin:'#f0c8a0', hair:'#5a3a22', style:'bun', vest:'#3b82f6'}
];
MS.DATA.dlg = {
  intro:[
    {who:'senior', h:'Welcome to mammography department! Aaj se aap hamari biomedical team ka part ho. Main hoon Dr. Vikram, senior biomedical engineer. Aaj hum mammography machine ka complete inspection seekhenge.',
      e:'Welcome to the mammography department! From today you are part of our biomedical team. I am Dr. Vikram, the senior biomedical engineer. Today we will learn the complete inspection of the mammography machine.'},
    {who:'player', h:'Thank you sir! Main bahut excited hoon. Mujhe sab kuch seekhna hai.', e:'Thank you, sir! I am very excited. I want to learn everything.'},
    {who:'senior', h:'Bahut accha. Humari team mein Dr. Meera medical physicist hain aur Anjali ji senior radiographer hain. Teeno ke kaam alag hain, lekin hum saath mein kaam karte hain.',
      e:'Very good. In our team Dr. Meera is the medical physicist and Anjali is the senior radiographer. Our roles are different, but we work together.'},
    {who:'senior', h:'Ek baat yaad rakhna: safety sabse pehle. Is game mein sab kuch simulated hai. Real high-voltage ya radiation equipment par sirf authorised log kaam karte hain, aur AERB ke requirements follow karna zaroori hai.',
      e:'Remember one thing: safety comes first. Everything in this game is simulated. Only authorised people work on real high-voltage or radiation equipment, and AERB requirements must be followed.'},
    {who:'senior', h:'Chalo, pehle Mission Board dekho aur apna pehla level shuru karo. Arrow keys ya A aur D se chalo, aur E dabake cheezon se interact karo.',
      e:'Come on, first look at the Mission Board and begin your first level. Walk with the arrow keys or A and D, and press E to interact.'}
  ],
  firstTalk:{
    physicist:[{who:'physicist', h:'Hello! Main Dr. Meera, medical physicist. X-ray physics, kVp, mAs, HVL aur dose ka kaam mere paas hai. Jab bhi koi measurement samajh na aaye, mujhse poochna.',
      e:'Hello! I am Dr. Meera, the medical physicist. X-ray physics, kVp, mAs, HVL and dose are my area. Whenever a measurement is unclear, ask me.'}],
    radiographer:[{who:'radiographer', h:'Namaste! Main Anjali, senior radiographer. Patient positioning, compression aur image acquisition mera kaam hai. Yahan sab kuch phantom par simulate hoga, kisi real patient par nahi.',
      e:'Hello! I am Anjali, the senior radiographer. Patient positioning, compression and image acquisition are my work. Everything here is simulated on a phantom, never on a real patient.'}],
    senior:[{who:'senior', h:'Dobara swagat hai! Koi sawal ho toh poochho, ya mission board se naya kaam lo.', e:'Welcome back! Ask if you have a question, or pick up new work from the mission board.'}]
  },
  farewell:{
    senior:[{who:'senior', h:'Theek hai, dhyan se kaam karna aur safety yaad rakhna. Phir milte hain!', e:'All right, work carefully and remember safety. See you again!'},
            {who:'senior', h:'Bahut accha. Kuch bhi doubt ho toh seedha aa jana. Goodbye!', e:'Very good. Come straight to me if you have any doubt. Goodbye!'}],
    physicist:[{who:'physicist', h:'Okay, measurements dhyan se lena aur units check karna. Bye!', e:'Okay, take measurements carefully and check units. Bye!'},
               {who:'physicist', h:'Physics samajh ke karoge toh results khud samajh aayenge. Phir milte hain!', e:'If you understand the physics, the results will make sense by themselves. See you!'}],
    radiographer:[{who:'radiographer', h:'Thank you! Phantom positioning dhyan se karna. Take care!', e:'Thank you! Position the phantom carefully. Take care!'},
                  {who:'radiographer', h:'Bahut accha laga aapse baat karke. Phir milte hain!', e:'It was nice talking to you. See you again!'}]
  },
  qa:{
    senior:[
      {q:{h:'Sir, preventive maintenance kyun zaroori hai?', e:'Sir, why is preventive maintenance necessary?'},
       a:{h:'Preventive maintenance se fault hone se pehle hi problem pakad li jati hai. Isse downtime kam hota hai, patient safety bani rehti hai aur machine ki life badhti hai.', e:'Preventive maintenance catches problems before a fault happens. It reduces downtime, keeps patients safe and extends the life of the machine.'}},
      {q:{h:'Sir, agar machine mein error aaye toh pehle kya karna chahiye?', e:'Sir, what should I do first if the machine shows an error?'},
       a:{h:'Sabse pehle error message note karo, machine ko safe state mein rakho aur radiographer ko batao. Phir systematically inspect karo: power, cables, phir software. Kabhi interlock bypass mat karna.', e:'First note the error message, put the machine in a safe state and inform the radiographer. Then inspect systematically: power, cables, then software. Never bypass an interlock.'}},
      {q:{h:'Sir, agar image mein lines dikh rahi hain toh kya problem ho sakti hai?', e:'Sir, if lines are visible in the image, what could the problem be?'},
       a:{h:'Possible causes mein detector calibration issue, image processing problem ya detector-related fault ho sakta hai. Humein systematically inspect karna padega.', e:'Possible causes include a detector calibration issue, an image-processing problem or a detector fault. We must inspect systematically.'}}
    ],
    physicist:[
      {q:{h:'Madam, kVp aur mAs mein kya difference hai?', e:'Madam, what is the difference between kVp and mAs?'},
       a:{h:'kVp X-ray ki energy ya penetration decide karta hai, aur mAs X-ray ki quantity. Zyada kVp matlab zyada penetration, zyada mAs matlab zyada photons aur zyada dose.', e:'kVp decides the energy or penetration of the X-rays, and mAs decides the quantity. Higher kVp means more penetration; higher mAs means more photons and more dose.'}},
      {q:{h:'HVL ka matlab kya hota hai?', e:'What does HVL mean?'},
       a:{h:'Half Value Layer woh aluminium thickness hai jo X-ray beam ki intensity ko aadhi kar de. Isse beam quality pata chalti hai.', e:'Half Value Layer is the aluminium thickness that reduces the X-ray beam intensity to half. It tells us the beam quality.'}},
      {q:{h:'Detector uniformity kyun important hai?', e:'Why is detector uniformity important?'},
       a:{h:'Detector uniformity important hai kyunki agar detector ke kisi region mein abnormal response hai, toh image quality affect ho sakti hai.', e:'Detector uniformity is important because if any region of the detector responds abnormally, image quality can be affected.'}}
    ],
    radiographer:[
      {q:{h:'Compression itna zaroori kyun hai?', e:'Why is compression so necessary?'},
       a:{h:'Compression se breast tissue spread hota hai, isse dose kam hoti hai, scatter kam hota hai aur image sharp aati hai. Force hamesha limit ke andar rakhte hain.', e:'Compression spreads the breast tissue, which lowers dose, reduces scatter and gives a sharper image. Force is always kept within limits.'}},
      {q:{h:'Phantom kaise position karte hain?', e:'How is the phantom positioned?'},
       a:{h:'Phantom ko platform par chest wall edge ke saath align karte hain, taaki woh AEC sensor ke upar aaye. Phir paddle se halka compress karte hain.', e:'The phantom is aligned with the chest-wall edge of the platform so that it covers the AEC sensor. Then it is lightly compressed with the paddle.'}},
      {q:{h:'Daily QC mein radiographer kya check karta hai?', e:'What does the radiographer check in daily QC?'},
       a:{h:'Hum phantom image, display aur basic mechanical checks karte hain. Engineering ke deeper checks aap aur physicist karte ho. Responsibilities hospital ke hisaab se alag ho sakti hain.', e:'We check the phantom image, the display and basic mechanical items. Deeper engineering checks are done by you and the physicist. Responsibilities can differ between hospitals.'}}
    ]
  },
  react:{
    good:[{h:'Shabash! Bahut accha kaam.', e:'Well done! Very good work.'},{h:'Excellent! Aapne bilkul sahi kiya.', e:'Excellent! You did exactly the right thing.'}],
    bad:[{h:'Koi baat nahi, dobara try karo. Dhyan se dekho.', e:'No problem, try again. Look carefully.'},{h:'Galti se seekhna hi engineering hai. Procedure phir se dekho.', e:'Learning from mistakes is engineering. Look at the procedure again.'}]
  },
  levelBrief:[
    {h:'Level one mein aap orientation karoge. Teeno colleagues se milo, saare rooms visit karo aur storage room se apne tools uthao.', e:'In Level 1 you do your orientation. Meet all three colleagues, visit every room and pick up your tools from the storage room.'},
    {h:'Level two mein machine ke fundamentals seekhoge. Exam room mein machine kholo, startup karo, ek simulated acquisition chalao aur phir shutdown karo.', e:'In Level 2 you learn the machine fundamentals. Open the machine in the exam room, start it up, run a simulated acquisition and then shut it down.'},
    {h:'Ab har component ko ek-ek karke inspect karo. Seventeen components hain. Inspection checklist aur multimeter ka use karna seekho.', e:'Now inspect every component one by one. There are seventeen components. Learn to use the inspection checklist and the multimeter.'},
    {h:'Installation aur acceptance testing. Mechanical alignment, emergency stop aur interlock, electrical safety aur thickness indicator ke tests karo.', e:'Installation and acceptance testing. Perform the mechanical alignment, emergency stop and interlock, electrical safety and thickness indicator tests.'},
    {h:'Quality control laboratory. Phantom, compression, kVp, HVL, detector uniformity aur resolution ke tests karo. Dr. Meera tumhe guide karengi.', e:'Quality control laboratory. Perform the phantom, compression, kVp, HVL, detector uniformity and resolution tests. Dr. Meera will guide you.'},
    {h:'Preventive maintenance. Daily, weekly aur monthly inspection karo, aur complete checklist experiment, artifacts aur ghosting tests bhi.', e:'Preventive maintenance. Do the daily, weekly and monthly inspections, and also the complete checklist experiment and the artifact and ghosting tests.'},
    {h:'Troubleshooting! Pehle paanch fault missions solve karo. Systematically socho: symptom, inspection, diagnosis, repair aur verification.', e:'Troubleshooting! Solve the first five fault missions. Think systematically: symptom, inspection, diagnosis, repair and verification.'},
    {h:'Radiation safety. Dose measurement, collimation test aur survey meter ka use karo, aur safety quiz pass karo.', e:'Radiation safety. Do the dose measurement, the collimation test and use the survey meter, and pass the safety quiz.'},
    {h:'Hospital equipment management. Baaki saare missions poore karo, inventory restock karo, calibration log karo aur service report banao.', e:'Hospital equipment management. Finish all remaining missions, restock inventory, log a calibration and prepare a service report.'},
    {h:'Final practical examination. Components, inspection, experiments, maintenance aur troubleshooting, sab kuch cover hoga. All the best!', e:'The final practical examination. It covers components, inspection, experiments, maintenance and troubleshooting. All the best!'}
  ],
  levelDone:[
    {h:'Level one complete! Orientation ho gayi. Ab machine ko samajhte hain.', e:'Level 1 complete! Orientation is done. Now let us understand the machine.'},
    {h:'Level two complete! Aapne machine ko start, operate aur shutdown kiya. Bahut badhiya.', e:'Level 2 complete! You started, operated and shut down the machine. Very good.'},
    {h:'Level three complete! Ab aapko saare components ki pehchaan hai.', e:'Level 3 complete! You now know all the components.'},
    {h:'Level four complete! Acceptance testing ke basics aapko aa gaye.', e:'Level 4 complete! You have the basics of acceptance testing.'},
    {h:'Level five complete! Quality control ke important tests ho gaye.', e:'Level 5 complete! The important quality-control tests are done.'},
    {h:'Level six complete! Preventive maintenance aapko aa gaya.', e:'Level 6 complete! You have mastered preventive maintenance.'},
    {h:'Level seven complete! Troubleshooting mein aap taiyar ho rahe ho.', e:'Level 7 complete! You are getting ready for troubleshooting.'},
    {h:'Level eight complete! Radiation safety ka kaam bahut accha raha.', e:'Level 8 complete! Your radiation safety work was very good.'},
    {h:'Level nine complete! Ab final examination ka time hai.', e:'Level 9 complete! It is time for the final examination.'},
    {h:'Congratulations! Aapne final practical examination pass kar liya. Ab aap ek confident biomedical engineer ho.', e:'Congratulations! You passed the final practical examination. You are now a confident biomedical engineer.'}
  ],
  safety:{ h:'Yaad rakhna, ye game ek educational simulation hai. Real mammography machine ko service karne ke liye manufacturer-authorised training zaroori hai, aur AERB requirements follow karni hoti hain.',
           e:'Remember, this game is an educational simulation. Servicing a real mammography machine needs manufacturer-authorised training, and AERB requirements must be followed.' }
};
