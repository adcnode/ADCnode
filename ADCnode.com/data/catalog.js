/**
 * ADCnode Project Catalog
 * Edit projects directly here, or open manage.html in your browser to add, edit,
 * or remove projects without touching code, then click "Download catalog.js".
 */
window.ADCNODE_CATEGORIES = [
  { id: "iot", label: "IoT" },
  { id: "arduino", label: "Arduino" },
  { id: "rpi", label: "Raspberry Pi and Pico" },
  { id: "embedded", label: "Embedded" },
  { id: "electrical", label: "Electrical" },
  { id: "mini", label: "Mini projects" }
];

window.ADCNODE_PROJECTS = [
  // --- IoT ---
  {
    id: "iot-smart-irrigation",
    category: "iot",
    board: "ESP32",
    tags: ["IoT", "ESP32", "Sensors"],
    popular: true,
    name: "Smart Irrigation System",
    description: "Reads soil moisture and sends the data to your phone, and switches a pump on when the soil is dry.",
    fullDescription: "A soil moisture sensor reads how dry the soil is. An ESP32 board sends the reading to your phone and turns a water pump on or off automatically.",
    howItWorks: [
      "The sensor measures moisture in the soil.",
      "The board reads the value and compares it with a limit you set.",
      "If the soil is too dry, the board switches the pump on through a relay.",
      "The reading is sent over WiFi to a dashboard on your phone."
    ],
    whatYouLearn: "How sensors work, reading analog values, controlling a relay, and sending data over WiFi.",
    components: "ESP32 board, soil moisture sensor, relay module, small water pump, jumper wires, power supply.",
    goodFor: "Final-year and mini projects in ECE, EEE, EIE, Mechatronics, and Agriculture-related branches.",
    price: 2200,
    image: ""
  },
  {
    id: "iot-rfid-attendance",
    category: "iot",
    board: "ESP32 / Arduino",
    tags: ["IoT", "ESP32", "RFID"],
    popular: true,
    name: "RFID Attendance System",
    description: "Records who scanned a card and when, and stores it online.",
    fullDescription: "Scans RFID cards or key tags and logs attendance timestamps automatically to an online sheet or dashboard.",
    howItWorks: [
      "A student or staff member taps their RFID card on the reader.",
      "The controller reads the unique card ID and checks it against the stored list.",
      "The attendance record with timestamp is uploaded over WiFi.",
      "A buzzer and LED confirm a valid or unknown scan."
    ],
    whatYouLearn: "SPI communication with RFID modules, data logging, WiFi requests, and status indication.",
    components: "ESP32 or Arduino board, RC522 RFID reader, RFID cards/tags, buzzer, LEDs, jumper wires, power supply.",
    goodFor: "ECE, CSE, IT, EEE, and Diploma mini or final-year projects.",
    price: 2400,
    image: ""
  },
  {
    id: "iot-gas-leak-detector",
    category: "iot",
    board: "ESP32",
    tags: ["IoT", "ESP32", "Safety"],
    popular: true,
    name: "Gas Leak Detector with Alert",
    description: "Senses gas and sends a phone alert with a buzzer.",
    fullDescription: "Detects LPG or smoke levels using a gas sensor, triggers an immediate local buzzer warning, and sends a phone alert over WiFi.",
    howItWorks: [
      "The MQ gas sensor continuously monitors air around the kitchen or lab.",
      "The ESP32 reads the analog voltage and compares it against a safety threshold.",
      "If gas crosses the limit, the buzzer sounds and warning LED lights up.",
      "An alert notification is sent to your phone over WiFi."
    ],
    whatYouLearn: "Analog sensor calibration, threshold alerts, buzzer control, and IoT notifications.",
    components: "ESP32 board, MQ gas sensor module, buzzer, status LED, jumper wires, power supply.",
    goodFor: "ECE, EEE, EIE, and Mechatronics safety projects.",
    price: 1950,
    image: ""
  },
  {
    id: "iot-smart-energy-meter",
    category: "iot",
    board: "ESP32",
    tags: ["IoT", "ESP32", "Energy"],
    popular: false,
    name: "Smart Energy Meter",
    description: "Measures power use and shows the readings on a dashboard.",
    fullDescription: "Tracks voltage, current, and power consumption of a connected load and updates live energy readings on an online dashboard.",
    howItWorks: [
      "Voltage and current sensors read the electrical load continuously.",
      "The ESP32 calculates real-time power and energy usage.",
      "Readings are displayed locally and transmitted over WiFi.",
      "You can monitor consumption trends from your phone or browser."
    ],
    whatYouLearn: "AC power measurement concepts, sensor interfacing, energy calculations, and live dashboards.",
    components: "ESP32 board, voltage/current sensor module, display module, jumper wires, power supply.",
    goodFor: "EEE, ECE, and EIE final-year energy monitoring projects.",
    price: 2800,
    image: ""
  },
  {
    id: "iot-temp-humidity-monitor",
    category: "iot",
    board: "ESP32",
    tags: ["IoT", "ESP32", "Monitoring"],
    popular: false,
    name: "Temperature and Humidity Monitor",
    description: "Logs readings to the cloud and shows a live chart.",
    fullDescription: "Measures ambient temperature and humidity and plots live trends on a cloud dashboard accessible from any phone.",
    howItWorks: [
      "The digital sensor captures temperature and humidity periodically.",
      "The ESP32 processes the readings and checks for error values.",
      "Data is sent over WiFi to a cloud chart dashboard.",
      "Historical readings can be viewed remotely anytime."
    ],
    whatYouLearn: "Digital sensor reading, WiFi connectivity, periodic logging, and cloud charting.",
    components: "ESP32 board, DHT temperature and humidity sensor, jumper wires, USB cable / power supply.",
    goodFor: "Beginner IoT submissions across ECE, CSE, IT, and Diploma branches.",
    price: 1750,
    image: ""
  },

  // --- Arduino ---
  {
    id: "ard-obstacle-avoiding-robot",
    category: "arduino",
    board: "Arduino",
    tags: ["Arduino", "Robotics", "Ultrasonic"],
    popular: true,
    name: "Obstacle Avoiding Robot",
    description: "Drives itself and turns away from obstacles.",
    fullDescription: "Uses an ultrasonic sensor to scan ahead for obstacles and steers its chassis around them automatically.",
    howItWorks: [
      "The robot drives forward using DC geared motors and a motor driver.",
      "The ultrasonic sensor measures distance to the nearest object ahead.",
      "When an obstacle is close, the Arduino stops and scans left and right.",
      "It turns toward the clearer path and continues moving."
    ],
    whatYouLearn: "Ultrasonic distance sensing, servo sweeping, DC motor control, and decision logic.",
    components: "Arduino board, ultrasonic sensor, servo mount, L298N motor driver, 2-wheel chassis with motors, battery pack.",
    goodFor: "Robotics mini projects in ECE, EEE, Mechanical, and Mechatronics.",
    price: 1950,
    image: ""
  },
  {
    id: "ard-line-follower",
    category: "arduino",
    board: "Arduino",
    tags: ["Arduino", "Robotics", "IR Sensors"],
    popular: false,
    name: "Line Follower Robot",
    description: "Follows a black line using infrared sensors.",
    fullDescription: "Tracks a dark path on a light surface using infrared sensors and differential motor speed control.",
    howItWorks: [
      "Left and right IR sensors detect the contrast between the black line and white floor.",
      "The Arduino reads both sensor outputs continuously.",
      "It adjusts left and right motor directions to stay centered on the line.",
      "Sharp turns are handled smoothly by slowing or reversing one wheel."
    ],
    whatYouLearn: "IR reflectance sensing, feedback control logic, and motor driver interfacing.",
    components: "Arduino board, IR sensor modules, motor driver, robot chassis with DC motors, battery pack.",
    goodFor: "First- and second-year robotics and automation labs or competitions.",
    price: 1850,
    image: ""
  },
  {
    id: "ard-digital-door-lock",
    category: "arduino",
    board: "Arduino",
    tags: ["Arduino", "Security", "Keypad"],
    popular: false,
    name: "Digital Door Lock with Keypad",
    description: "Opens only when the right code is entered.",
    fullDescription: "Secures a solenoid lock with matrix keypad entry, status feedback on screen, and buzzer warning on wrong attempts.",
    howItWorks: [
      "You type a PIN code on the 4x4 matrix keypad.",
      "The Arduino compares the entered PIN with the stored password.",
      "A matching code energizes the relay to unlock the solenoid latch.",
      "An incorrect code keeps the lock closed and sounds a short alert."
    ],
    whatYouLearn: "Keypad matrix scanning, LCD feedback, relay switching, and password verification logic.",
    components: "Arduino board, 4x4 keypad, LCD display, relay module, solenoid lock, buzzer, power supply.",
    goodFor: "Mini projects in ECE, EEE, CSE, and Diploma courses.",
    price: 2350,
    image: ""
  },
  {
    id: "ard-street-light",
    category: "arduino",
    board: "Arduino",
    tags: ["Arduino", "Automation", "LDR"],
    popular: false,
    name: "Automatic Street Light Controller",
    description: "Switches lights on when it gets dark.",
    fullDescription: "Automatically controls street lighting based on ambient daylight using a light-dependent resistor (LDR) and relay.",
    howItWorks: [
      "The LDR measures surrounding daylight continuously.",
      "The Arduino reads the voltage divider signal on an analog pin.",
      "At dusk, the board turns the light load on through a relay or driver.",
      "At dawn, it switches the light off automatically to save power."
    ],
    whatYouLearn: "LDR voltage dividers, analog thresholds, hysteresis, and relay load control.",
    components: "Arduino board, LDR sensor module, relay module, LED/lamp demo load, jumper wires, power supply.",
    goodFor: "Beginner engineering, EEE, and Diploma automation projects.",
    price: 1200,
    image: ""
  },

  // --- Raspberry Pi and Pico ---
  {
    id: "rpi-weather-station",
    category: "rpi",
    board: "Raspberry Pi",
    tags: ["Raspberry Pi", "Python", "Web Dashboard"],
    popular: true,
    name: "Raspberry Pi Weather Station",
    description: "Collects temperature, pressure, and humidity data and shows it on a web page.",
    fullDescription: "A Python-powered environmental station running on Raspberry Pi that serves live weather readings to any device on your network.",
    howItWorks: [
      "The sensor reads temperature, humidity, and barometric pressure.",
      "A Python script on the Raspberry Pi logs and formats the readings.",
      "A lightweight local web server displays live data in the browser.",
      "Open the web page from your laptop or phone to see real-time updates."
    ],
    whatYouLearn: "I2C sensor interfacing, Python scripting on Linux, and hosting a local web dashboard.",
    components: "Raspberry Pi board, weather sensor module (temp/humidity/pressure), jumper wires, SD card image instructions, power supply.",
    goodFor: "CSE, IT, ECE, and final-year projects requiring Linux and Python.",
    price: 4900,
    image: ""
  },
  {
    id: "rpi-pico-heart-rate",
    category: "rpi",
    board: "Raspberry Pi Pico",
    tags: ["Pico", "MicroPython", "Health Sensor"],
    popular: false,
    name: "Pico Heart Rate Monitor",
    description: "Shows heart rate on a small display.",
    fullDescription: "Reads pulse signals from an optical heart-rate sensor using Raspberry Pi Pico and shows live beats per minute (BPM) on an OLED or LCD screen.",
    howItWorks: [
      "Place your finger gently on the optical pulse sensor.",
      "The Pico reads the analog pulse waveform and detects each beat.",
      "It calculates your heart rate in beats per minute (BPM).",
      "The live BPM value updates cleanly on the small display."
    ],
    whatYouLearn: "ADC sampling on Pico, peak detection basics, and I2C display driving.",
    components: "Raspberry Pi Pico, optical pulse sensor, OLED/LCD display, jumper wires, USB cable.",
    goodFor: "Biomedical, ECE, and MicroPython mini or final-year projects.",
    price: 1900,
    image: ""
  },

  // --- Embedded ---
  {
    id: "emb-digital-voting-machine",
    category: "embedded",
    board: "Arduino / Microcontroller",
    tags: ["Embedded", "LCD", "Buttons"],
    popular: false,
    name: "Digital Voting Machine",
    description: "Records candidate votes via push buttons on an LCD screen with buzzer confirmation and tally.",
    fullDescription: "A standalone electronic voting demonstrator with separate candidate buttons, voter lock control, and a results tally display.",
    howItWorks: [
      "Each candidate is assigned a dedicated push button.",
      "When a voter presses a button, the controller increments that count.",
      "A buzzer sounds and the LCD confirms the vote has been cast.",
      "The presiding officer presses the result button to view final totals."
    ],
    whatYouLearn: "Button debouncing, state management, LCD formatting, and tally counters.",
    components: "Microcontroller board, push buttons, 16x2 LCD display, buzzer, jumper wires, power supply.",
    goodFor: "ECE, EEE, and Diploma embedded systems mini projects.",
    price: 1650,
    image: ""
  },

  // --- Electrical ---
  {
    id: "elec-overload-relay",
    category: "electrical",
    board: "Microcontroller + Relay",
    tags: ["Electrical", "Protection", "Current Sensor"],
    popular: true,
    name: "Overload Protection Relay",
    description: "Cuts power when current goes above a set limit.",
    fullDescription: "Continuously monitors load current and trips a protective relay automatically whenever current exceeds the safe limit.",
    howItWorks: [
      "A current sensor measures the load current in real time.",
      "The controller compares the reading against your configured trip limit.",
      "If an overload is detected, the relay disconnects the load immediately.",
      "An indicator alerts the user until the system is safely reset."
    ],
    whatYouLearn: "Current sensing, relay protection logic, threshold tuning, and fault indication.",
    components: "Controller board, current sensor module, relay module, buzzer/LED indicators, jumper wires, power supply.",
    goodFor: "EEE and EIE protection and switchgear mini or final-year projects.",
    price: 2300,
    image: ""
  },
  {
    id: "elec-solar-tracker",
    category: "electrical",
    board: "Arduino + Servo",
    tags: ["Electrical", "Solar", "LDR"],
    popular: false,
    name: "Solar Tracker",
    description: "Turns a small panel to follow the light.",
    fullDescription: "Automatically tilts a mini solar panel toward the brightest light source using dual LDR sensors and servo actuation.",
    howItWorks: [
      "Two LDR sensors sit on opposite edges of the solar panel.",
      "The controller compares brightness on the left and right sides.",
      "If one side receives more light, the servo rotates the panel toward it.",
      "When both readings match, the panel holds position for peak capture."
    ],
    whatYouLearn: "Differential analog sensing, closed-loop servo control, and solar energy basics.",
    components: "Controller board, small solar panel, dual LDR modules, servo motor, mounting bracket, power supply.",
    goodFor: "EEE, Renewable Energy, Mechanical, and Mechatronics projects.",
    price: 2150,
    image: ""
  },

  // --- Mini projects (school and diploma) ---
  {
    id: "mini-water-level-indicator",
    category: "mini",
    board: "Basic Electronics",
    tags: ["Mini project", "School", "Sensors"],
    popular: false,
    name: "Water Level Indicator",
    description: "Shows low, medium, and full tank levels with LEDs and alerts when the tank overflows.",
    fullDescription: "A simple, safe water-level sensing circuit ideal for school science fairs and diploma starter demonstrations.",
    howItWorks: [
      "Probes are placed at low, medium, and full heights inside a container.",
      "As water touches each probe, the corresponding indicator LED lights up.",
      "When water reaches the top probe, a buzzer alerts against overflow."
    ],
    whatYouLearn: "Basic transistor switching, conductivity sensing, LED indicators, and buzzer wiring.",
    components: "Transistor/driver circuit, probes, LEDs, buzzer, battery clip, connecting wires.",
    goodFor: "School science exhibitions and first-year diploma mini projects.",
    price: 600,
    image: ""
  },
  {
    id: "mini-rain-alarm",
    category: "mini",
    board: "Basic Electronics",
    tags: ["Mini project", "School", "Alarm"],
    popular: false,
    name: "Rain Alarm",
    description: "Detects water droplets on a sensor plate and activates an audible buzzer alert.",
    fullDescription: "A compact, beginner-friendly rain detection kit that sounds a buzzer immediately when water lands on the sensor pad.",
    howItWorks: [
      "Water droplets bridge the copper tracks on the rain sensor plate.",
      "A small current triggers the transistor/driver stage.",
      "The buzzer sounds immediately to warn about rain."
    ],
    whatYouLearn: "Sensor plate conduction, simple amplification, and audible alarm wiring.",
    components: "Rain sensor plate, driver circuit, buzzer, LED, battery holder, jumper wires.",
    goodFor: "School science fairs and beginner electronics demos.",
    price: 550,
    image: ""
  },
  {
    id: "mini-burglar-alarm",
    category: "mini",
    board: "Basic Electronics",
    tags: ["Mini project", "School", "Security"],
    popular: false,
    name: "Burglar Alarm",
    description: "Triggers a loud buzzer and LED warning when a tripwire or IR beam is broken.",
    fullDescription: "An entry-level security alarm demonstrator that warns instantly when movement or a broken beam triggers the circuit.",
    howItWorks: [
      "The sensor monitors a doorway, line, or IR beam.",
      "Breaking the beam or tripwire changes the circuit signal.",
      "The buzzer and warning LED turn on immediately."
    ],
    whatYouLearn: "Basic security sensor switching, alarm output driving, and circuit troubleshooting.",
    components: "IR/tripwire sensor stage, buzzer, warning LED, battery connector, jumper wires.",
    goodFor: "School science projects and starter diploma demos.",
    price: 650,
    image: ""
  },
  {
    id: "mini-light-following-robot",
    category: "mini",
    board: "Basic Electronics",
    tags: ["Mini project", "School", "Robotics"],
    popular: false,
    name: "Light-Following Robot",
    description: "Moves toward a torch or bright light source using twin LDR sensors and DC motors.",
    fullDescription: "A fun, hands-on mini robot that chases a flashlight beam using simple light sensors and motors.",
    howItWorks: [
      "Twin LDR sensors face slightly left and right at the front of the robot.",
      "Shining a torch on one side triggers that side's motor.",
      "The robot steers directly toward the light source."
    ],
    whatYouLearn: "LDR light sensing, basic motor control, and wheeled robot assembly.",
    components: "2 LDR sensors, driver circuit, mini chassis with twin DC motors, wheels, battery holder.",
    goodFor: "School robotics clubs, science fairs, and beginner electronics.",
    price: 950,
    image: ""
  }
];
