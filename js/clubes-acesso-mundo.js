/* © 2026 Alan Evangelista De Souza Martins · A.E.S.M (AlanSouzaDev7). Todos os direitos reservados. Autor: Alan Evangelista De Souza Martins (A.E.S.M). Uso, cópia ou redistribuição só com autorização do autor (veja LICENSE). */
/* Marca d'água de autoria: Alan Evangelista De Souza Martins · A.E.S.M · assinatura 6cc30cc465 · Entre Linhas */
/* ==========================================================================
   Entre Linhas — segundas divisões de fora: cadastro, bordão, GOL! e escolhas da cena composta de cada clube
   (Championship, LaLiga 2, Serie B, 2. Bundesliga, Ligue 2, USL Championship e Primera Nacional).
   Cena: js/hero-scenes-acesso-mundo.js (marco da cidade + personagem + céu, nas cores do clube; a combinação é única).
   Fatos e fontes: dados/identidades/<liga>.json. Gerado a partir da conferência de 21/12/2026; clube ainda não aprovado
   pelo dono só aparece na prévia.
   ========================================================================== */
(() => {
  "use strict";
  const ESPN = (id) => `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`;
  const PAISES = {
    inglaterra2: { nome: "Inglaterra (Championship)", liga: "championship", pais: "Inglaterra" },
    espanha2: { nome: "Espanha (LaLiga 2)", liga: "laliga-2", pais: "Espanha" },
    italia2: { nome: "Itália (Serie B)", liga: "serie-b-italia", pais: "Itália" },
    alemanha2: { nome: "Alemanha (2. Bundesliga)", liga: "bundesliga-2", pais: "Alemanha" },
    franca2: { nome: "França (Ligue 2)", liga: "ligue-2", pais: "França" },
    eua2: { nome: "Estados Unidos (USL Championship)", liga: "usl-championship", pais: "Estados Unidos" },
    argentina2: { nome: "Argentina (Primera Nacional)", liga: "primera-nacional", pais: "Argentina" },
  };
  // país, id, nome, sigla, nome curto, cidade, fundação, estádio, apelido, cores, camisa, id na ESPN, bordão, céu, marco, personagem
  const L = [
    ["inglaterra2", "middlesbrough", "Middlesbrough", "MBO", "Middlesbrough", "Middlesbrough", 1876, "Riverside Stadium", "Boro", ["#e2001a", "#ffffff", "#111111"], "solid", 369, "A ponte do Tees", "tarde", "ponte", "luz"],
    ["inglaterra2", "wolverhampton", "Wolverhampton", "WOL", "Wolverhampton", "Wolverhampton", 1877, "Molineux Stadium", "Wolves", ["#fdb913", "#231f20", "#ffffff"], "solid", 380, "A fornalha do Black Country", "noite", "fabrica", "chama"],
    ["inglaterra2", "west-bromwich", "West Bromwich", "WBA", "West Bromwich", "West Bromwich", 1878, "The Hawthorns", "Baggies", ["#122f67", "#ffffff", "#111111"], "vstripes", 383, "O sabiá do espinheiro", "dia", "campo", "ave"],
    ["inglaterra2", "stoke-city", "Stoke City", "STK", "Stoke City", "Stoke-on-Trent", 1863, "bet365 Stadium", "Potters", ["#e03a3e", "#ffffff", "#111111"], "vstripes", 336, "Os fornos dos oleiros", "aurora", "fabrica", "luz"],
    ["inglaterra2", "birmingham-city", "Birmingham City", "BIR", "Birmingham City", "Birmingham", 1875, "St. Andrew's Stadium", "Blues", ["#0033a0", "#ffffff", "#111111"], "solid", 392, "Pelos canais de Birmingham", "noite", "rio", "luz"],
    ["inglaterra2", "southampton", "Southampton", "SOU", "Southampton", "Southampton", 1885, "St. Mary's Stadium", "Saints", ["#d71920", "#ffffff", "#111111"], "vstripes", 376, "O porto dos Saints", "dia", "porto", "luz"],
    ["inglaterra2", "swansea-city", "Swansea City", "SWA", "Swansea City", "Swansea", 1912, "Swansea.com Stadium", "Swans", ["#ffffff", "#111111", "#c8a24a"], "solid", 318, "Os cisnes da baía", "tarde", "praia", "ave"],
    ["inglaterra2", "west-ham", "West Ham", "WHU", "West Ham", "Londres", 1895, "London Stadium", "Hammers", ["#7a263a", "#1bb1e7", "#ffffff"], "solid", 371, "Os martelos do estaleiro", "noite", "porto", "bola"],
    ["inglaterra2", "norwich-city", "Norwich City", "NOR", "Norwich City", "Norwich", 1902, "Carrow Road", "Canaries", ["#fff200", "#00a650", "#111111"], "solid", 381, "Os canários da catedral", "dia", "catedral", "ave"],
    ["inglaterra2", "sheffield-united", "Sheffield United", "SHU", "Sheffield United", "Sheffield", 1889, "Bramall Lane", "Blades", ["#ee2737", "#ffffff", "#111111"], "vstripes", 398, "As lâminas de aço", "tarde", "fabrica", "raio"],
    ["inglaterra2", "queens-park-rangers", "Queens Park Rangers", "QPR", "Queens Park Rangers", "Londres", 1882, "MATRADE Loftus Road", "Hoops", ["#1d5ba4", "#ffffff", "#111111"], "hstripes", 334, "Os aros de Loftus Road", "noite", "cidade", "bola"],
    ["inglaterra2", "wrexham", "Wrexham", "WRE", "Wrexham", "Wrexham", 1864, "STōK Cae Ras", "Red Dragons", ["#e2001a", "#ffffff", "#111111"], "solid", 352, "O fogo do dragão galês", "noite", "castelo", "chama"],
    ["inglaterra2", "bolton-wanderers", "Bolton Wanderers", "BOL", "Bolton Wanderers", "Bolton", 1874, "Toughsheet Community Stadium", "Trotters", ["#ffffff", "#263c7e", "#111111"], "solid", 358, "Das charnecas de Bolton", "neblina", "campo", "ave"],
    ["inglaterra2", "portsmouth", "Portsmouth", "PTH", "Portsmouth", "Portsmouth", 1898, "Fratton Park", "Pompey", ["#001489", "#ffffff", "#e2001a"], "solid", 385, "A estrela e a lua crescente", "noite", "porto", "estrela"],
    ["inglaterra2", "blackburn-rovers", "Blackburn Rovers", "BLB", "Blackburn Rovers", "Blackburn", 1875, "Ewood Park", "Rovers", ["#009ee0", "#ffffff", "#111111"], "solid", 365, "A cidade do algodão", "dia", "fabrica", "bandeira"],
    ["inglaterra2", "cardiff-city", "Cardiff City", "CAR", "Cardiff City", "Cardiff", 1899, "Cardiff City Stadium", "Bluebirds", ["#0070b5", "#ffffff", "#111111"], "solid", 347, "Voa, pássaro azul!", "dia", "castelo", "ave"],
    ["inglaterra2", "charlton-athletic", "Charlton Athletic", "CAT", "Charlton Athletic", "Londres", 1905, "The Valley", "Addicks", ["#e2001a", "#ffffff", "#111111"], "solid", 372, "O peixe do Addicks", "tarde", "rio", "peixe"],
    ["inglaterra2", "millwall", "Millwall", "MWL", "Millwall", "Londres", 1885, "The Den", "Lions", ["#001d5e", "#ffffff", "#111111"], "solid", 391, "Das docas de Londres", "neblina", "porto", "luz"],
    ["inglaterra2", "lincoln-city", "Lincoln City", "LIN", "Lincoln City", "Lincoln", 1884, "LNER Stadium", "Imps", ["#e2001a", "#ffffff", "#111111"], "vstripes", 314, "O diabinho da catedral", "noite", "catedral", "luz"],
    ["inglaterra2", "watford", "Watford", "WAT", "Watford", "Watford", 1881, "Vicarage Road", "Hornets", ["#fbee23", "#ed2127", "#111111"], "solid", 395, "As vespas de Hertfordshire", "dia", "campo", "bandeira"],
    ["inglaterra2", "derby-county", "Derby County", "DER", "Derby County", "Derby", 1884, "Pride Park", "Rams", ["#ffffff", "#111111", "#c8a24a"], "solid", 374, "O carneiro do Derwent", "aurora", "rio", "luz"],
    ["inglaterra2", "bristol-city", "Bristol City", "BRC", "Bristol City", "Bristol", 1897, "Ashton Gate", "Robins", ["#e2001a", "#ffffff", "#111111"], "solid", 333, "O pisco da ponte pênsil", "tarde", "ponte", "ave"],
    ["inglaterra2", "burnley", "Burnley", "BUR", "Burnley", "Burnley", 1882, "Turf Moor", "Clarets", ["#6c1d45", "#99d6ea", "#ffffff"], "solid", 379, "Os teares dos Peninos", "neblina", "campo", "luz"],
    ["inglaterra2", "preston-north-end", "Preston North End", "PNE", "Preston North End", "Preston", 1880, "Deepdale", "Lilywhites", ["#ffffff", "#002f6c", "#111111"], "solid", 394, "Os Invencíveis de 1889", "noite", "torre", "estrela"],
    ["espanha2", "castellon", "Castellón", "CAS", "Castellón", "Castellón de la Plana", 1922, "Nou Estadi Castalia", "Albinegros", ["#111111", "#ffffff", "#888888"], "vstripes", 4438, "Brisa dos laranjais", "tarde", "praia", "luz"],
    ["espanha2", "almeria", "Almería", "ALM", "Almería", "Almería", 1989, "Power Horse Stadium", "Indálicos", ["#e2001a", "#ffffff", "#111111"], "vstripes", 6832, "A fortaleza da Alcazaba", "dia", "castelo", "luz"],
    ["espanha2", "burgos", "Burgos", "BGS", "Burgos", "Burgos", 1922, "Estadio Municipal de El Plantío", "Blanquinegros", ["#ffffff", "#111111", "#888888"], "solid", 12597, "A catedral de Burgos", "neblina", "catedral", "ave"],
    ["espanha2", "eibar", "Eibar", "EIB", "Eibar", "Eibar", 1940, "Ipurua", "Armeros", ["#0a2a8a", "#a6192e", "#ffffff"], "vstripes", 3752, "Entre as montanhas bascas", "neblina", "montanha", "raio"],
    ["espanha2", "mallorca", "Mallorca", "MLL", "Mallorca", "Palma", 1916, "Estadi Mallorca Son Moix", "Bermellones", ["#e2001a", "#111111", "#f6c21b"], "solid", 84, "A catedral sobre o mar", "tarde", "catedral", "barco"],
    ["espanha2", "granada", "Granada", "GRA", "Granada", "Granada", 1931, "Nuevo Estadio de Los Cármenes", "Nazaríes", ["#e2001a", "#ffffff", "#111111"], "hstripes", 3747, "Os palácios da Alhambra", "tarde", "castelo", "luz"],
    ["espanha2", "girona", "Girona", "GIR", "Girona", "Girona", 1930, "Estadi Montilivi", "Gironistes", ["#e2001a", "#ffffff", "#111111"], "vstripes", 9812, "As casas do rio Onyar", "tarde", "rio", "luz"],
    ["espanha2", "cordoba", "Córdoba", "CCF", "Córdoba", "Córdoba", 1906, "Estadio Municipal Nuevo El Arcángel", "Califas", ["#1a8a3a", "#ffffff", "#111111"], "vstripes", 8447, "A ponte romana do califado", "noite", "ponte", "luz"],
    ["espanha2", "real-valladolid", "Real Valladolid", "VLL", "Real Valladolid", "Valladolid", 1928, "Estadio José Zorrilla", "Pucelanos", ["#5b2d8e", "#ffffff", "#111111"], "vstripes", 95, "Às margens do Pisuerga", "noite", "rio", "ave"],
    ["espanha2", "sporting-de-gijon", "Sporting de Gijón", "SGI", "Sporting de Gijón", "Gijón", 1905, "Estadio El Molinón-Enrique Castro \"Quini\"", "Rojiblancos", ["#e2001a", "#ffffff", "#111111"], "vstripes", 3788, "As gaivotas do Cantábrico", "neblina", "praia", "ave"],
    ["espanha2", "las-palmas", "Las Palmas", "LPA", "Las Palmas", "Las Palmas", 1949, "Estadio Gran Canaria", "Amarillos", ["#ffe500", "#0055a5", "#ffffff"], "solid", 98, "O peixe de Las Canteras", "dia", "praia", "peixe"],
    ["espanha2", "real-oviedo", "Real Oviedo", "OVI", "Real Oviedo", "Oviedo", 1926, "Estadio Carlos Tartiere", "Carbayones", ["#0055a5", "#ffffff", "#111111"], "solid", 92, "A folha do carbayón", "neblina", "torre", "folha"],
    ["espanha2", "sabadell", "Sabadell", "SAB", "Sabadell", "Sabadell", 1903, "Estadi Municipal de la Nova Creu Alta", "Arlequinats", ["#1d6bb5", "#ffffff", "#111111"], "solid", 11487, "Os teares da Catalunha", "dia", "fabrica", "bandeira"],
    ["espanha2", "tenerife", "Tenerife", "TEN", "Tenerife", "Santa Cruz de Tenerife", 1922, "Estadio Heliodoro Rodríguez López", "Chicharreros", ["#ffffff", "#0055a5", "#111111"], "solid", 245, "A luz do Teide", "tarde", "vulcao", "luz"],
    ["espanha2", "fc-andorra", "FC Andorra", "AND", "FC Andorra", "Andorra la Vella", 1942, "Estadi de la FAF d'Encamp", "Tricolors", ["#1d3f8f", "#f6d300", "#e2001a"], "solid", 20179, "Entre os Pireneus", "dia", "montanha", "bandeira"],
    ["espanha2", "eldense", "Eldense", "ELD", "Eldense", "Elda", 1921, "Estadio Municipal Nuevo Pepico Amat", "Azulgranas", ["#1d6bb5", "#e2001a", "#ffffff"], "solid", 7320, "A cidade do calçado", "noite", "fabrica", "estrela"],
    ["espanha2", "leganes", "Leganés", "LEG", "Leganés", "Leganés", 1928, "Estadio Municipal de Butarque", "Pepineros", ["#1d6bb5", "#ffffff", "#111111"], "vstripes", 17534, "As hortas de pepino", "dia", "campo", "folha"],
    ["espanha2", "albacete", "Albacete", "ALB", "Albacete", "Albacete", 1940, "Carlos Belmonte", "Queso Mecánico", ["#ffffff", "#111111", "#e2001a"], "solid", 2737, "Os moinhos da Mancha", "tarde", "moinho", "luz"],
    ["espanha2", "real-sociedad-b", "Real Sociedad B", "RSB", "Real Sociedad B", "San Sebastián", 1955, "Instalaciones de Zubieta", "Sanse", ["#0055a5", "#ffffff", "#111111"], "vstripes", 20983, "As colinas de Zubieta", "neblina", "campo", "bola"],
    ["espanha2", "celta-fortuna", "Celta Fortuna", "CFO", "Celta Fortuna", "Vigo", 1927, "Balaidos", "Celtiñas", ["#8ac8f0", "#ffffff", "#e2001a"], "solid", 131858, "O porto de Vigo", "neblina", "porto", "barco"],
    ["espanha2", "cadiz", "Cádiz", "CAD", "Cádiz", "Cádiz", 1910, "Nuevo Mirandilla", "Amarillos", ["#f6d300", "#0055a5", "#ffffff"], "solid", 3842, "A cúpula dourada", "tarde", "cupula", "luz"],
    ["espanha2", "ceuta", "Ceuta", "CEU", "Ceuta", "Ceuta", 1996, "Estadio Alfonso Murube", "Caballas", ["#ffffff", "#111111", "#e2001a"], "solid", 5404, "As Muralhas Reais", "dia", "muralha", "barco"],
    ["italia2", "palermo", "Palermo", "PLR", "Palermo", "Palermo", 1900, "Stadio Renzo Barbera", "Rosanero", ["#f4a6c0", "#111111", "#ffffff"], "solid", 2923, "As cúpulas vermelhas", "tarde", "cupula", "luz"],
    ["italia2", "modena", "Modena", "MOD", "Modena", "Módena", 1912, "Alberto Braglia", "Canarini", ["#f6d300", "#0055a5", "#ffffff"], "solid", 2573, "A torre Ghirlandina", "dia", "torre", "ave"],
    ["italia2", "mantova", "Mantova", "MAN", "Mantova", "Mântua", 1911, "Stadio Danilo Martelli", "Virgiliani", ["#e2001a", "#ffffff", "#111111"], "solid", 3991, "Os lagos de Virgílio", "neblina", "rio", "luz"],
    ["italia2", "sudtirol", "Südtirol", "SUD", "Südtirol", "Bolzano", 1974, "Stadio Druso", "Biancorossi", ["#ffffff", "#e2001a", "#111111"], "solid", 11139, "As Dolomitas", "noite", "montanha", "estrela"],
    ["italia2", "avellino", "Avellino", "AVE", "Avellino", "Avellino", 1912, "Partenio", "Lupi", ["#1a8a3a", "#ffffff", "#111111"], "solid", 4055, "Os lobos da Irpinia", "tarde", "montanha", "ave"],
    ["italia2", "ascoli", "Ascoli", "ASC", "Ascoli", "Ascoli Piceno", 1898, "Stadio Cino e Lillo Del Duca", "Bianconeri", ["#111111", "#ffffff", "#888888"], "vstripes", 3346, "A cidade das cem torres", "tarde", "torre", "luz"],
    ["italia2", "carrarese", "Carrarese", "CRR", "Carrarese", "Carrara", 1908, "Dei Marmi", "Marmiferi", ["#f6d300", "#0055a5", "#ffffff"], "solid", 3988, "O mármore das Apuanas", "dia", "montanha", "luz"],
    ["italia2", "benevento", "Benevento", "BEN", "Benevento", "Benevento", 1929, "Stadio Ciro Vigorito", "Streghe", ["#e2001a", "#f6d300", "#ffffff"], "vstripes", 4059, "As bruxas e o arco", "noite", "arco", "chama"],
    ["italia2", "pisa", "Pisa", "PIS", "Pisa", "Pisa", 1909, "Arena Garibaldi - Stadio Romeo Anconetani", "Nerazzurri", ["#111111", "#0055a5", "#ffffff"], "vstripes", 3956, "A torre inclinada", "dia", "torre", "bandeira"],
    ["italia2", "sampdoria", "Sampdoria", "SAM", "Sampdoria", "Gênova", 1946, "Stadio Luigi Ferraris", "Blucerchiati", ["#1d5ba4", "#ffffff", "#e2001a"], "hstripes", 2734, "O porto de Gênova", "tarde", "porto", "barco"],
    ["italia2", "hellas-verona", "Hellas Verona", "VER", "Hellas Verona", "Verona", 1903, "Stadio Marcantonio Bentegodi", "Gialloblù", ["#f6d300", "#1d3f8f", "#ffffff"], "solid", 119, "A Arena de Verona", "noite", "arco", "estrela"],
    ["italia2", "cremonese", "Cremonese", "CRE", "Cremonese", "Cremona", 1903, "Stadio Giovanni Zini", "Grigiorossi", ["#aaaaaa", "#e2001a", "#ffffff"], "vstripes", 4050, "O Torrazzo e os violinos", "tarde", "torre", "estrela"],
    ["italia2", "cesena", "Cesena", "CES", "Cesena", "Cesena", 2018, "Estadio Dino Manuzzi", "Cavallucci marini", ["#ffffff", "#111111", "#888888"], "solid", 3337, "Os cavalos-marinhos", "tarde", "praia", "peixe"],
    ["italia2", "arezzo", "Arezzo", "ARE", "Arezzo", "Arezzo", 1923, "Stadio Città di Arezzo", "Amaranto", ["#8a1e3a", "#ffffff", "#111111"], "solid", 3345, "A Piazza Grande", "tarde", "muralha", "bandeira"],
    ["italia2", "catanzaro", "Catanzaro", "CTZ", "Catanzaro", "Catanzaro", 1927, "Stadio Nicola Ceravolo", "Aquile", ["#f6d300", "#e2001a", "#ffffff"], "solid", 3257, "A águia da ponte Bisantis", "tarde", "ponte", "ave"],
    ["italia2", "padova", "Padova", "PAD", "Padova", "Pádua", 1910, "Euganeo", "Biancoscudati", ["#ffffff", "#e2001a", "#111111"], "solid", 3952, "As cúpulas do Santo", "aurora", "cupula", "luz"],
    ["italia2", "juve-stabia", "Juve Stabia", "JST", "Juve Stabia", "Castellammare di Stabia", 1907, "Romeo Menti di Castellammare", "Vespe", ["#f6d300", "#0055a5", "#ffffff"], "solid", 3975, "Diante do Vesúvio", "tarde", "vulcao", "luz"],
    ["italia2", "virtus-entella", "Virtus Entella", "ENT", "Virtus Entella", "Chiavari", 1914, "Comunale Aldo Gastaldi", "Biancocelesti", ["#8ac8f0", "#ffffff", "#111111"], "solid", 11137, "A Riviera da Ligúria", "dia", "praia", "barco"],
    ["italia2", "empoli", "Empoli", "EMP", "Empoli", "Empoli", 1920, "Stadio Carlo Castellani - Computer Gross Arena", "Azzurri", ["#0055a5", "#ffffff", "#111111"], "solid", 2574, "As colinas da Toscana", "tarde", "campo", "luz"],
    ["italia2", "vicenza", "Vicenza", "VIC", "Vicenza", "Vicenza", 1902, "Romeo Menti di Vicenza", "Lanerossi", ["#e2001a", "#ffffff", "#111111"], "vstripes", 120, "A cidade de Palladio", "neblina", "cupula", "estrela"],
    ["alemanha2", "hertha-berlim", "Hertha Berlim", "BSC", "Hertha Berlim", "Berlim", 1892, "Olympic Stadium Berlin", "Die alte Dame", ["#005ca9", "#ffffff", "#111111"], "solid", 129, "O Portão de Brandemburgo", "noite", "arco", "luz"],
    ["alemanha2", "magdeburg", "Magdeburg", "FCM", "Magdeburg", "Magdeburgo", 1965, "MDCC-Arena", "Der Club", ["#005ca9", "#ffffff", "#111111"], "solid", 10382, "A catedral do Elba", "neblina", "catedral", "ave"],
    ["alemanha2", "wolfsburg", "Wolfsburg", "WOB", "Wolfsburg", "Wolfsburg", 1945, "Volkswagen Arena", "Die Wölfe", ["#65b32e", "#ffffff", "#111111"], "solid", 138, "As quatro chaminés", "noite", "fabrica", "luz"],
    ["alemanha2", "nuremberg", "Nuremberg", "FCN", "Nuremberg", "Nuremberg", 1900, "Max-Morlock-Stadion", "Der Club", ["#a6192e", "#111111", "#ffffff"], "solid", 269, "O castelo imperial", "noite", "castelo", "estrela"],
    ["alemanha2", "kaiserslautern", "Kaiserslautern", "FCK", "Kaiserslautern", "Kaiserslautern", 1900, "Fritz-Walter Stadion", "Die Roten Teufel", ["#e2001a", "#ffffff", "#111111"], "solid", 130, "Os diabos vermelhos do Betze", "noite", "campo", "chama"],
    ["alemanha2", "bochum", "Bochum", "VFL", "Bochum", "Bochum", 1938, "Vonovia Ruhrstadion", "Die Unabsteigbaren", ["#005ca9", "#ffffff", "#111111"], "solid", 121, "A torre da mina", "tarde", "fabrica", "bandeira"],
    ["alemanha2", "dynamo-dresden", "Dynamo Dresden", "SGD", "Dynamo Dresden", "Dresden", 1953, "Rudolf Harbig Stadium", "Die Schwarz-Gelben", ["#f6d300", "#111111", "#ffffff"], "solid", 7017, "A cúpula da Frauenkirche", "aurora", "cupula", "luz"],
    ["alemanha2", "heidenheim", "Heidenheim", "FCH", "Heidenheim", "Heidenheim", 2007, "Voith-Arena", "Die Heidenheimer", ["#e2001a", "#0055a5", "#ffffff"], "solid", 6418, "O castelo Hellenstein", "dia", "castelo", "bandeira"],
    ["alemanha2", "hannover-96", "Hannover 96", "HAN", "Hannover 96", "Hanôver", 1896, "HDI Arena", "Die Roten", ["#e2001a", "#111111", "#ffffff"], "solid", 2428, "A cúpula sobre o lago", "aurora", "cupula", "ave"],
    ["alemanha2", "arminia-bielefeld", "Arminia Bielefeld", "DSC", "Arminia Bielefeld", "Bielefeld", 1905, "SchücoArena", "Die Arminen", ["#004e95", "#ffffff", "#111111"], "solid", 2506, "O castelo de Sparrenburg", "noite", "castelo", "luz"],
    ["alemanha2", "st-pauli", "St. Pauli", "STP", "St. Pauli", "Hamburgo", 1910, "Millerntor-Stadion", "Freibeuter der Liga", ["#5a3a2a", "#ffffff", "#e2001a"], "solid", 270, "A bandeira pirata do porto", "noite", "porto", "bandeira"],
    ["alemanha2", "darmstadt", "Darmstadt", "DAR", "Darmstadt", "Darmstadt", 1898, "Merck-Stadion am Böllenfalltor", "Die Lilien", ["#004e95", "#ffffff", "#111111"], "solid", 3812, "Os lírios da torre", "dia", "torre", "folha"],
    ["alemanha2", "eintracht-braunschweig", "Eintracht Braunschweig", "EBS", "Eintracht Braunschweig", "Brunsvique", 1895, "Eintracht-Stadion", "Die Löwen", ["#f6d300", "#0055a5", "#ffffff"], "solid", 3067, "O leão de Henrique", "tarde", "castelo", "luz"],
    ["alemanha2", "holstein-kiel", "Holstein Kiel", "KSV", "Holstein Kiel", "Kiel", 1900, "Holstein-Stadion", "Die Störche", ["#0055a5", "#ffffff", "#e2001a"], "solid", 7884, "As velas de Kiel", "dia", "porto", "barco"],
    ["alemanha2", "energie-cottbus", "Energie Cottbus", "FCE", "Energie Cottbus", "Cottbus", 1966, "Stadion Der Freundschaft", "Die Lausitzer", ["#e2001a", "#ffffff", "#111111"], "solid", 123, "A energia da Lusácia", "tarde", "fabrica", "raio"],
    ["alemanha2", "osnabruck", "Osnabrück", "OSN", "Osnabrück", "Osnabrück", 1899, "Stadion an der Bremer Brücke", "Die Lila-Weißen", ["#5b2d8e", "#ffffff", "#111111"], "solid", 7013, "A cidade da paz", "aurora", "catedral", "ave"],
    ["alemanha2", "greuther-furth", "Greuther Fürth", "SGF", "Greuther Fürth", "Fürth", 1903, "Sportpark Ronhof - Thomas Sommer", "Kleeblatt", ["#1a8a3a", "#ffffff", "#111111"], "solid", 3070, "O trevo de Fürth", "dia", "torre", "folha"],
    ["alemanha2", "karlsruher", "Karlsruher", "KSC", "Karlsruher", "Karlsruhe", 1894, "BBBank Wildpark", "Die Blau-Weißen", ["#005ca9", "#ffffff", "#111111"], "solid", 4471, "A cidade em leque", "aurora", "castelo", "luz"],
    ["franca2", "saint-etienne", "Saint-Étienne", "STE", "Saint-Étienne", "Saint-Étienne", 1919, "Stade Geoffroy Guichard", "Les Verts", ["#00843d", "#ffffff", "#111111"], "solid", 178, "Os verdes da mina", "noite", "fabrica", "luz"],
    ["franca2", "nancy", "Nancy", "ASN", "Nancy", "Nancy", 1910, "Stade Marcel-Picot", "Chardons", ["#e2001a", "#ffffff", "#111111"], "solid", 3267, "Os portões dourados", "noite", "arco", "folha"],
    ["franca2", "reims", "Reims", "REI", "Reims", "Reims", 1931, "Stade Auguste Delaune", "Rouge et Blanc", ["#e2001a", "#ffffff", "#111111"], "solid", 3243, "A catedral dos reis", "tarde", "catedral", "luz"],
    ["franca2", "montpellier", "Montpellier", "MHS", "Montpellier", "Montpellier", 1919, "Stade de la Mosson", "La Paillade", ["#0a2a6a", "#f58113", "#ffffff"], "solid", 274, "O Arco do Peyrou", "tarde", "arco", "luz"],
    ["franca2", "dunkerque", "Dunkerque", "DUN", "Dunkerque", "Dunquerque", 1909, "Stade Marcel-Tribut", "Les Maritimes", ["#0055a5", "#ffffff", "#111111"], "solid", 7732, "O farol do mar do Norte", "neblina", "farol", "luz"],
    ["franca2", "metz", "Metz", "MET", "Metz", "Metz", 1932, "Stade Saint-Symphorien", "Les Grenats", ["#8a1e3a", "#ffffff", "#111111"], "solid", 177, "A Lanterna de Deus", "noite", "catedral", "luz"],
    ["franca2", "red-star", "Red Star", "RSF", "Red Star", "Saint-Ouen", 1897, "Stade Bauer", "L'Étoile", ["#1a8a3a", "#ffffff", "#e2001a"], "solid", 11884, "A estrela de Jules Rimet", "noite", "cidade", "estrela"],
    ["franca2", "dijon", "Dijon", "DIJ", "Dijon", "Dijon", 1998, "Stade Gaston-Gérard", "Les Rouges", ["#e2001a", "#ffffff", "#111111"], "solid", 3170, "A torre dos duques", "tarde", "torre", "estrela"],
    ["franca2", "pau", "Pau", "PAU", "Pau", "Pau", 1959, "Nouste Camp", "Les Maynats", ["#f6d300", "#0055a5", "#ffffff"], "solid", 10678, "O balcão dos Pireneus", "tarde", "montanha", "luz"],
    ["franca2", "annecy", "Annecy", "ANN", "Annecy", "Annecy", 1927, "Parc des Sports", "Les Annéciens", ["#e2001a", "#ffffff", "#111111"], "solid", 18066, "O lago dos Alpes", "dia", "montanha", "barco"],
    ["franca2", "boulogne", "Boulogne", "USB", "Boulogne", "Bolonha-sobre-o-Mar", 1898, "Stade de la Libération", "Les Boulonnais", ["#e2001a", "#111111", "#ffffff"], "solid", 7869, "O porto de pesca", "neblina", "porto", "peixe"],
    ["franca2", "nantes", "Nantes", "NTS", "Nantes", "Nantes", 1943, "Stade de la Beaujoire", "Les Canaris", ["#f6d300", "#1a8a3a", "#ffffff"], "solid", 165, "Os canários do castelo", "dia", "castelo", "ave"],
    ["franca2", "guingamp", "Guingamp", "EAG", "Guingamp", "Guingamp", 1912, "Stade Municipal de Roudourou", "En Avant", ["#e2001a", "#111111", "#ffffff"], "solid", 171, "O campo da Bretanha", "neblina", "campo", "bandeira"],
    ["franca2", "rodez", "Rodez", "RAF", "Rodez", "Rodez", 1929, "Stade Paul-Lignon", "Sang et Or", ["#e2001a", "#f6d300", "#ffffff"], "solid", 7719, "A catedral de arenito rosa", "aurora", "catedral", "luz"],
    ["franca2", "sochaux", "Sochaux", "SOC", "Sochaux", "Montbéliard", 1928, "Stade Bonal", "Les Lionceaux", ["#f6d300", "#0055a5", "#ffffff"], "solid", 272, "Os leõezinhos da fábrica", "noite", "fabrica", "luz"],
    ["franca2", "laval", "Laval", "LAV", "Laval", "Laval", 1902, "Stade Francis Le Basser", "Les Tangos", ["#f58113", "#111111", "#ffffff"], "solid", 3266, "A ponte velha do Mayenne", "tarde", "ponte", "luz"],
    ["franca2", "clermont", "Clermont", "CLE", "Clermont", "Clermont-Ferrand", 1984, "Stade Gabriel-Montpied", "Les Lanciers", ["#e2001a", "#0055a5", "#ffffff"], "solid", 3171, "O Puy de Dôme", "dia", "vulcao", "luz"],
    ["franca2", "grenoble", "Grenoble", "GFO", "Grenoble", "Grenoble", 1892, "Stade des Alpes", "Les Isérois", ["#0055a5", "#ffffff", "#111111"], "solid", 6994, "As bolhas da Bastilha", "noite", "montanha", "luz"],
    ["eua2", "tampa-bay-rowdies", "Tampa Bay Rowdies", "TBR", "Tampa Bay Rowdies", "São Petersburgo (Flórida)", 2008, "Al Lang Stadium", "Rowdies", ["#00843d", "#f6d300", "#ffffff"], "hstripes", 17361, "A bola na baía de Tampa", "tarde", "praia", "bola"],
    ["eua2", "charleston-battery", "Charleston Battery", "CHS", "Charleston Battery", "Charleston", 1993, "Ralph Lundy Field at Patriots Point", "Battery", ["#f6d300", "#111111", "#ffffff"], "solid", 9729, "Os canhões da Battery", "tarde", "porto", "luz"],
    ["eua2", "new-mexico-united", "New Mexico United", "NMU", "New Mexico United", "Albuquerque", 2018, "Isotopes Park", "The Black and Yellow", ["#f6d300", "#111111", "#ffffff"], "solid", 19408, "Os balões de Albuquerque", "aurora", "deserto", "balao"],
    ["eua2", "detroit-city-fc", "Detroit City FC", "DET", "Detroit City FC", "Detroit", 2012, "Keyworth Stadium", "Le Rouge", ["#8a1e3a", "#f6c21b", "#ffffff"], "solid", 19179, "A Motor City", "noite", "fabrica", "luz"],
    ["eua2", "sacramento-republic-fc", "Sacramento Republic FC", "SAC", "Sacramento Republic FC", "Sacramento", 2012, "Heart Health Park", "Republic", ["#9a1b2f", "#f6c21b", "#ffffff"], "solid", 17828, "A ponte dourada", "tarde", "ponte", "luz"],
    ["eua2", "el-paso-locomotive-fc", "El Paso Locomotive FC", "ELP", "El Paso Locomotive FC", "El Paso", 2018, "Southwest University Park", "Locomotive", ["#0a2a5a", "#f58113", "#ffffff"], "solid", 19407, "O trem do deserto", "tarde", "deserto", "luz"],
    ["eua2", "lexington", "Lexington", "LEX", "Lexington", "Lexington", 2021, "Lexington Stadium", "Lexington SC", ["#1d6bb5", "#f6c21b", "#ffffff"], "solid", 21822, "A capital dos cavalos", "dia", "campo", "bandeira"],
    ["eua2", "louisville-city-fc", "Louisville City FC", "LOU", "Louisville City FC", "Louisville", 2014, "Lynn Family Stadium", "Boys in Purple", ["#5b2d8e", "#f6c21b", "#ffffff"], "solid", 17832, "O barco a vapor do Ohio", "tarde", "rio", "luz"],
    ["eua2", "colorado-springs-switchbacks", "Colorado Springs Switchbacks FC", "COS", "Colorado Springs Switchbacks FC", "Colorado Springs", 2013, "Weidner Field", "Switchbacks", ["#0a2a5a", "#f6c21b", "#ffffff"], "solid", 17830, "As curvas do Pikes Peak", "aurora", "montanha", "luz"],
    ["eua2", "pittsburgh-riverhounds", "Pittsburgh Riverhounds", "PIT", "Pittsburgh Riverhounds", "Pittsburgh", 1998, "Highmark Stadium", "Hounds", ["#111111", "#f6c21b", "#ffffff"], "solid", 17827, "A cidade das pontes", "noite", "ponte", "luz"],
    ["eua2", "san-antonio-fc", "San Antonio FC", "SAF", "San Antonio FC", "San Antonio", 2016, "Toyota Field", "SAFC", ["#111111", "#e2001a", "#ffffff"], "solid", 18265, "A estrela do Texas", "tarde", "muralha", "estrela"],
    ["eua2", "fc-tulsa", "FC Tulsa", "TUL", "FC Tulsa", "Tulsa", 2013, "ONEOK Field", "Scissortails", ["#0a2a5a", "#f58113", "#ffffff"], "solid", 18446, "A tesourinha de Oklahoma", "tarde", "campo", "ave"],
    ["eua2", "hartford-athletic", "Hartford Athletic", "HFD", "Hartford Athletic", "Hartford", 2018, "Trinity Health Stadium", "Athletic", ["#00843d", "#0a2a5a", "#ffffff"], "solid", 19411, "A cúpula dourada do Capitólio", "dia", "cupula", "luz"],
    ["eua2", "rhode-island-fc", "Rhode Island FC", "RIF", "Rhode Island FC", "Pawtucket", 2019, "Centreville Bank Stadium", "The Ocean State", ["#0a2a5a", "#f6c21b", "#ffffff"], "solid", 22164, "Os faróis do Ocean State", "noite", "farol", "luz"],
    ["eua2", "phoenix-rising-fc", "Phoenix Rising FC", "PHX", "Phoenix Rising FC", "Phoenix", 2014, "Phoenix Rising Stadium at 38th St/Washington", "Rising", ["#e2001a", "#111111", "#ffffff"], "solid", 17850, "A fênix do deserto", "tarde", "deserto", "chama"],
    ["eua2", "orange-county-sc", "Orange County SC", "OCS", "Orange County SC", "Irvine", 2010, "Championship Soccer Stadium", "Orange County", ["#f58113", "#111111", "#ffffff"], "solid", 18455, "As praias da Califórnia", "tarde", "praia", "bola"],
    ["eua2", "oakland-roots", "Oakland Roots", "OAK", "Oakland Roots", "Oakland", 2018, "Oakland-Alameda County Coliseum", "Roots", ["#111111", "#e2001a", "#1a8a3a"], "solid", 20687, "Os carvalhos da baía", "noite", "ponte", "folha"],
    ["eua2", "las-vegas-lights-fc", "Las Vegas Lights FC", "LVL", "Las Vegas Lights FC", "Las Vegas", 2017, "Cashman Field", "Lights", ["#f58113", "#1d6bb5", "#ffffff"], "solid", 18987, "As luzes de neon", "noite", "cidade", "luz"],
    ["eua2", "miami-fc", "Miami FC", "MFC", "Miami FC", "Miami", 2015, "Riccardo Silva Stadium", "The Blues", ["#1d6bb5", "#ffffff", "#111111"], "solid", 18159, "A baía de Biscayne", "dia", "praia", "ave"],
    ["eua2", "indy-eleven", "Indy Eleven", "IND", "Indy Eleven", "Indianápolis", 2013, "Michael A. Carroll Stadium", "Eleven", ["#0a2a5a", "#e2001a", "#ffffff"], "solid", 17360, "O monumento de Indianápolis", "tarde", "torre", "bandeira"],
    ["eua2", "loudoun-united-fc", "Loudoun United FC", "LDN", "Loudoun United FC", "Leesburg", 2018, "Segra Field", "Loudoun", ["#e2001a", "#0a2a5a", "#ffffff"], "solid", 19410, "Os vinhedos da Virgínia", "dia", "campo", "bandeira"],
    ["eua2", "birmingham-legion-fc", "Birmingham Legion FC", "BHM", "Birmingham Legion FC", "Birmingham (Alabama)", 2017, "Protective Stadium", "Legion", ["#111111", "#c8a24a", "#ffffff"], "solid", 19405, "As fornalhas da Magic City", "noite", "fabrica", "chama"],
    ["eua2", "monterey-bay", "Monterey Bay", "MBY", "Monterey Bay", "Seaside", 2021, "Cardinale Stadium", "Union", ["#0a3a5a", "#f6c21b", "#ffffff"], "solid", 21370, "A névoa da baía de Monterey", "neblina", "praia", "peixe"],
    ["eua2", "brooklyn-fc", "Brooklyn FC", "BKN", "Brooklyn FC", "Nova York", 1949, "Maimonides Park", "Brooklyn", ["#111111", "#ffffff", "#888888"], "solid", 131579, "A ponte do Brooklyn", "noite", "ponte", "estrela"],
    ["eua2", "sporting-jax", "Sporting JAX", "JAX", "Sporting JAX", "Jacksonville", 2022, "Hodges Stadium", "Sporting JAX", ["#0a2a5a", "#00b0b0", "#ffffff"], "solid", 131578, "O rio St. Johns", "tarde", "rio", "ave"],
    ["argentina2", "godoy-cruz", "Godoy Cruz", "GOD", "Godoy Cruz", "Godoy Cruz", 1921, "Estadio Feliciano Gambarte", "Tomba", ["#1d3f8f", "#ffffff", "#111111"], "vstripes", 6756, "Ao pé dos Andes", "tarde", "montanha", "luz"],
    ["argentina2", "ferro-carril-oeste", "Ferro Carril Oeste", "FCO", "Ferro Carril Oeste", "Buenos Aires", 1904, "Estadio Arquitecto Ricardo Etcheverri", "Verdolagas", ["#1a8a3a", "#ffffff", "#111111"], "solid", 9743, "O trem do Oeste", "noite", "cidade", "luz"],
    ["argentina2", "atlanta", "Atlanta", "CAA", "Atlanta", "Buenos Aires", 1904, "Don León Kolbovsky", "Bohemios", ["#f6d300", "#0055a5", "#ffffff"], "vstripes", 10146, "Os boêmios de Villa Crespo", "noite", "cidade", "estrela"],
    ["argentina2", "deportivo-moron", "Deportivo Morón", "DMO", "Deportivo Morón", "Morón", 1947, "Estadio Nuevo Francisco Urbano", "Gallo", ["#e2001a", "#ffffff", "#111111"], "solid", 10154, "O galo de Morón", "aurora", "torre", "ave"],
    ["argentina2", "temperley", "Temperley", "TEM", "Temperley", "Temperley", 1912, "Alfredo Beranger", "Gasolero", ["#8ac8f0", "#ffffff", "#111111"], "solid", 10162, "O celeste do sul", "dia", "campo", "bandeira"],
    ["argentina2", "tristan-suarez", "Tristán Suárez", "TSU", "Tristán Suárez", "Tristán Suárez", 1929, "Estadio 20 de Octubre", "Lechero", ["#ffffff", "#1d6bb5", "#111111"], "solid", 10163, "Os tambos do campo", "aurora", "campo", "luz"],
    ["argentina2", "deportivo-madryn", "Deportivo Madryn", "MAD", "Deportivo Madryn", "Puerto Madryn", 1924, "Coliseo del Golfo", "Aurinegro", ["#f6d300", "#111111", "#ffffff"], "solid", 18260, "As baleias do Golfo Nuevo", "dia", "praia", "peixe"],
    ["argentina2", "colon-santa-fe", "Colón (Santa Fe)", "CSF", "Colón (Santa Fe)", "Santa Fé", 1905, "Brigadier Gral. Estanislao López", "Sabalero", ["#e2001a", "#111111", "#ffffff"], "solid", 7, "O sábalo do rio", "dia", "rio", "peixe"],
    ["argentina2", "gimnasia-y-esgrima-jujuy", "Gimnasia y Esgrima (Jujuy)", "GEJ", "Gimnasia y Esgrima (Jujuy)", "San Salvador de Jujuy", 1931, "23 de Agosto", "Lobo jujeño", ["#0055a5", "#ffffff", "#111111"], "solid", 5263, "As montanhas coloridas", "dia", "montanha", "luz"],
    ["argentina2", "midland", "Midland", "MDL", "Midland", "Libertad", 1914, "Estadio Ferrocarril Midland", "Funebrero", ["#111111", "#8ac8f0", "#ffffff"], "solid", 10109, "O trem Midland", "noite", "campo", "luz"],
    ["argentina2", "deportivo-maipu", "Deportivo Maipú", "DMA", "Deportivo Maipú", "Maipú", 1927, "Estadio Omar Higinio Sperdutti", "Cruzado", ["#e2001a", "#111111", "#ffffff"], "solid", 11978, "Os vinhedos de Maipú", "tarde", "campo", "folha"],
    ["argentina2", "colegiales", "Colegiales", "CLG", "Colegiales", "Munro", 1908, "Estadio Libertarios Unidos", "Tricolor", ["#0055a5", "#e2001a", "#f6d300"], "solid", 10149, "O tricolor de Munro", "dia", "cidade", "bandeira"],
    ["argentina2", "gimnasia-y-tiro-salta", "Gimnasia y Tiro (Salta)", "GTS", "Gimnasia y Tiro (Salta)", "Salta", 1902, "Monumental de Vicente López", "Albo", ["#ffffff", "#111111", "#888888"], "solid", 10743, "O vale de Salta", "noite", "montanha", "estrela"],
    ["argentina2", "san-martin-san-juan", "San Martín (San Juan)", "SMJ", "San Martín (San Juan)", "San Juan", 1907, "Estadio Ingeniero Hilario Sánchez", "Verdinegro", ["#1a8a3a", "#111111", "#ffffff"], "vstripes", 7845, "O Vale da Lua", "tarde", "deserto", "luz"],
    ["argentina2", "almirante-brown", "Almirante Brown", "AMB", "Almirante Brown", "Isidro Casanova", 1912, "Fragata Presidente Sarmiento", "La Fragata", ["#f6d300", "#111111", "#ffffff"], "solid", 9740, "A fragata do almirante", "tarde", "rio", "barco"],
    ["argentina2", "ciudad-de-bolivar", "Ciudad de Bolívar", "CBV", "Ciudad de Bolívar", "Bolívar", 2002, "Estadio Municipal Eva Perón", "Celeste", ["#8ac8f0", "#ffffff", "#111111"], "solid", 21799, "A pampa de Bolívar", "tarde", "campo", "luz"],
    ["argentina2", "estudiantes-buenos-aires", "Estudiantes (Buenos Aires)", "EBA", "Estudiantes (Buenos Aires)", "Caseros", 1898, "Estadio Ciudad de Caseros", "Pincha de Caseros", ["#111111", "#ffffff", "#888888"], "vstripes", 17352, "Desde 1898 em Caseros", "noite", "cidade", "bola"],
    ["argentina2", "atletico-de-rafaela", "Atlético de Rafaela", "ARA", "Atlético de Rafaela", "Rafaela", 1907, "Estadio Nuevo Monumental", "La Crema", ["#8ac8f0", "#ffffff", "#111111"], "vstripes", 9747, "A bacia leiteira", "aurora", "campo", "luz"],
    ["argentina2", "san-martin-tucuman", "San Martín (Tucumán)", "SMT", "San Martín (Tucumán)", "San Miguel de Tucumán", 1909, "Estadio La Ciudadela", "Santo", ["#e2001a", "#ffffff", "#111111"], "vstripes", 17814, "O Jardim da República", "aurora", "montanha", "estrela"],
    ["argentina2", "chaco-for-ever", "Chaco For Ever", "CFE", "Chaco For Ever", "Resistencia", 1913, "Estadio Juan Alberto García", "Negro", ["#111111", "#ffffff", "#888888"], "solid", 11963, "A cidade das esculturas", "tarde", "rio", "luz"],
    ["argentina2", "agropecuario", "Agropecuario", "AGR", "Agropecuario", "Carlos Casares", 2011, "Estadio Ofelia Rosenzuaig", "Sojero", ["#1a8a3a", "#f6d300", "#ffffff"], "solid", 13913, "Os campos da pampa", "dia", "campo", "folha"],
    ["argentina2", "quilmes", "Quilmes", "QUI", "Quilmes", "Quilmes", 1887, "Estadio Centenario Ciudad de Quilmes", "Cervecero", ["#ffffff", "#0a2a5a", "#111111"], "solid", 2741, "O cervecero de Quilmes", "tarde", "fabrica", "luz"],
    ["argentina2", "los-andes", "Los Andes", "LAD", "Los Andes", "Lomas de Zamora", 1917, "Eduardo Gallardón", "Milrayitas", ["#e2001a", "#ffffff", "#111111"], "vstripes", 13, "As mil listrinhas", "noite", "cidade", "bandeira"],
    ["argentina2", "chacarita-juniors", "Chacarita Juniors", "CHJ", "Chacarita Juniors", "Villa Maipú", 1906, "Chacarita Juniors", "Funebrero", ["#e2001a", "#111111", "#ffffff"], "vstripes", 6, "O tricolor de San Martín", "noite", "cidade", "luz"],
    ["argentina2", "almagro", "Almagro", "ALG", "Almagro", "José Ingenieros", 1911, "Tres de Febrero", "Tricolor", ["#0a2a5a", "#ffffff", "#111111"], "solid", 2, "Do bairro de Almagro", "noite", "cidade", "bola"],
    ["argentina2", "san-telmo", "San Telmo", "SNT", "San Telmo", "Dock Sud", 1904, "Dr. Osvaldo Baletto", "Candombero", ["#8ac8f0", "#ffffff", "#111111"], "solid", 10157, "O porto do Dock Sud", "tarde", "porto", "luz"],
    ["argentina2", "all-boys", "All Boys", "ALL", "All Boys", "Buenos Aires", 1913, "Estadio Islas Malvinas", "Albo", ["#ffffff", "#111111", "#888888"], "solid", 9786, "O albo de Floresta", "noite", "cidade", "bandeira"],
    ["argentina2", "racing-cordoba", "Racing (Córdoba)", "RCO", "Racing (Córdoba)", "Córdoba", 1924, "Estadio Miguel Sancho", "La Academia cordobesa", ["#8ac8f0", "#ffffff", "#111111"], "vstripes", 19145, "A catedral de Córdoba", "tarde", "catedral", "luz"],
    ["argentina2", "mitre-santiago-del-estero", "Mitre (Santiago del Estero)", "MIT", "Mitre (Santiago del Estero)", "Santiago del Estero", 1907, "Estadio Castiglione", "Aurinegro", ["#f6d300", "#111111", "#ffffff"], "solid", 11990, "O trem Mitre", "noite", "campo", "luz"],
    ["argentina2", "defensores-de-belgrano", "Defensores de Belgrano", "DBE", "Defensores de Belgrano", "Buenos Aires", 1906, "Juan Pasquale", "Dragón", ["#e2001a", "#111111", "#ffffff"], "solid", 10151, "O fogo do dragão de Núñez", "noite", "cidade", "chama"],
    ["argentina2", "patronato", "Patronato", "PAT", "Patronato", "Paraná", 1914, "Estadio Presbítero Bartolomé Grella", "Santo", ["#e2001a", "#111111", "#ffffff"], "solid", 10374, "Às margens do Paraná", "tarde", "rio", "barco"],
    ["argentina2", "central-norte", "Central Norte", "CNO", "Central Norte", "Salta", 1921, "Padre Ernesto Martearena", "Cuervo", ["#111111", "#ffffff", "#888888"], "vstripes", 11993, "O corvo de Salta", "tarde", "montanha", "ave"],
    ["argentina2", "nueva-chicago", "Nueva Chicago", "NCH", "Nueva Chicago", "Buenos Aires", 1911, "República de Mataderos", "Torito", ["#1a8a3a", "#111111", "#ffffff"], "vstripes", 236, "O torito de Mataderos", "tarde", "cidade", "bandeira"],
    ["argentina2", "acassuso", "Acassuso", "ACA", "Acassuso", "San Isidro", 1922, "La Quema", "Quemero", ["#1d6bb5", "#ffffff", "#111111"], "solid", 10145, "À beira do Rio da Prata", "dia", "rio", "barco"],
    ["argentina2", "san-miguel", "San Miguel", "SMI", "San Miguel", "Los Polvorines", 1922, "Malvinas Argentinas (Los Polvorines)", "Trueno Verde", ["#1a8a3a", "#ffffff", "#111111"], "solid", 10058, "O trovão verde", "noite", "campo", "raio"],
    ["argentina2", "guemes", "Güemes", "GUE", "Güemes", "Santiago del Estero", 1932, "Arturo Miranda", "Gaucho", ["#0055a5", "#ffffff", "#111111"], "solid", 18284, "Os gaúchos de Güemes", "tarde", "campo", "bandeira"],
  ];
  const mostraDe = (aprovados) => (id) => !!window.PLACAR_CONFIG?.galeria || aprovados.includes(id);
  const APROVADOS = L.map((x) => x[1]); // todos aprovados pelo dono em 21/12/2026
  const mostra = mostraDe(APROVADOS);
  const POR_PAIS = {}, MOTTO = {}, ESCOLHA = {};
  for (const [p, id, name, short, abbr, city, founded, stadium, nick, colors, kit, espn, motto, ceu, marco, pers] of L) {
    const P = PAISES[p];
    const c = { id, name, short, abbr, city, uf: P.pais, pais: P.pais, liga: P.liga, founded, stadium, nick, colors, kit, espn: String(espn), rival: null, goleada: null, extra: true, idol: null, nomes: [name], cena: Object.freeze({ ceu, marco, pers }) };
    Object.defineProperty(c, "logo", { enumerable: true, configurable: true, get: () => (window.PLACAR_CONFIG?.escudosOficiais === true ? ESPN(espn) : undefined) });
    (POR_PAIS[p] = POR_PAIS[p] || {})[id] = Object.freeze(c);
    MOTTO[id] = motto; ESCOLHA[id] = marco;
  }
  window.IDENTIDADES_MAO = window.IDENTIDADES_MAO || {};
  for (const [p, P] of Object.entries(PAISES)) {
    const CL = Object.freeze(POR_PAIS[p]);
    if (window.CLUBES_EXTRA) for (const [id, c] of Object.entries(CL)) if (!window.CLUBES_EXTRA[id]) window.CLUBES_EXTRA[id] = c;
    window.IDENTIDADES_MAO[p] = { nome: P.nome, liga: P.liga, clubes: CL, mostra, composta: true };
  }
  for (const [id, m] of Object.entries(MOTTO)) if (mostra(id)) window.SCENES?.registraMotto?.(id, m);

  const G = window.GOALBUG;
  if (!G?.registra) return;
  const lum = (h) => { const v = [1, 3, 5].map((i) => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const texto = (base) => ((lum(base) + 0.05) / 0.05 > 1.05 / (lum(base) + 0.05) ? "#111111" : "#ffffff");
  const fila = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  // ícone do marco, desenhado no centro do símbolo
  const ICONE = {
    torre: (c) => `<path d="M-6 14 V-4 L0 -16 L6 -4 V14 Z" fill="${c}"/>`,
    catedral: (c) => `<path d="M-14 14 V-2 L-10 -14 L-6 -2 H6 L10 -14 L14 -2 V14 Z" fill="${c}"/>`,
    ponte: (c) => `<path d="M-18 8 Q-9 -8 0 8 Q9 -8 18 8" stroke="${c}" stroke-width="3" fill="none"/><path d="M-20 -2 H20" stroke="${c}" stroke-width="3"/>`,
    porto: (c) => `<path d="M-14 12 V-12 H6 M-14 -4 L2 -12" stroke="${c}" stroke-width="3" fill="none"/><path d="M-4 6 H18 L14 12 H0 Z" fill="${c}"/>`,
    castelo: (c) => `<path d="M-14 14 V-4 H-10 V-8 H-6 V-4 H-2 V-12 H2 V-4 H6 V-8 H10 V-4 H14 V14 Z" fill="${c}"/>`,
    montanha: (c) => `<path d="M-18 12 L-6 -10 L2 2 L8 -6 L18 12 Z" fill="${c}"/>`,
    farol: (c) => `<path d="M-5 14 L-3 -8 H3 L5 14 Z M-4 -8 V-12 H4 V-8" fill="${c}"/><path d="M4 -10 L18 -14 M4 -10 L18 -6" stroke="${c}" stroke-width="1.4"/>`,
    moinho: (c) => `<path d="M-5 14 L-3 -4 H3 L5 14 Z" fill="${c}"/><path d="M0 -4 L-12 -16 M0 -4 L12 -16 M0 -4 L-12 8 M0 -4 L12 8" stroke="${c}" stroke-width="2.4"/>`,
    cidade: (c) => `${fila(5, (i) => `<rect x="${-16 + i * 7}" y="${-4 - (i * 7) % 12}" width="5" height="${18 + (i * 7) % 12}" fill="${c}"/>`)}`,
    campo: (c) => `<path d="M-18 12 Q-6 -2 4 6 Q12 -4 18 4 V12 Z" fill="${c}"/>`,
    muralha: (c) => `<path d="M-16 14 V-2 H-12 V-6 H-8 V-2 H-4 V-6 H0 V-2 H4 V-6 H8 V-2 H12 V-6 H16 V14 Z" fill="${c}"/>`,
    praia: (c) => `<path d="M-2 14 Q0 0 -2 -10" stroke="${c}" stroke-width="2.4" fill="none"/>${fila(4, (i) => `<path d="M-2 -10 q${-12 + i * 8} -4 ${-14 + i * 9} 4" stroke="${c}" stroke-width="2" fill="none"/>`)}<path d="M-18 14 q9 -4 18 0 t18 0" stroke="${c}" stroke-width="2" fill="none"/>`,
    fabrica: (c) => `<path d="M-16 14 V0 L-8 -6 V0 L0 -6 V0 L8 -6 V14 Z M10 14 V-14 H14 V14 Z" fill="${c}"/>`,
    rio: (c) => `<path d="M-16 4 H16 L12 10 H-12 Z" fill="${c}"/><path d="M0 4 V-14 L12 2 H0" fill="${c}"/>`,
    cupula: (c) => `<path d="M-14 14 V2 H14 V14 Z" fill="${c}"/><path d="M-12 2 A12 12 0 0 1 12 2 Z" fill="${c}"/><path d="M0 -10 V-16" stroke="${c}" stroke-width="2"/>`,
    arco: (c) => `<path d="M-16 14 V-10 H16 V14 H8 V2 A8 8 0 0 0 -8 2 V14 Z" fill="${c}"/>`,
    deserto: (c) => `<path d="M-18 12 L-14 -4 H-4 L0 12 Z M4 12 L8 -8 H16 L18 12 Z" fill="${c}"/>`,
    vulcao: (c) => `<path d="M-18 14 L-4 -8 H4 L18 14 Z" fill="${c}"/><circle cx="2" cy="-14" r="3" fill="${c}" opacity=".6"/><circle cx="6" cy="-18" r="4" fill="${c}" opacity=".4"/>`,
  };
  for (const [p, CL] of Object.entries(POR_PAIS)) for (const c of Object.values(CL)) {
    if (!mostra(c.id)) continue;
    const forte = c.colors.find((x) => !/^#(111111|ffffff)$/i.test(x)) || "#bdbdbd", outra = c.colors.find((x) => x !== forte) || "#ffffff";
    const t1 = texto(forte), t2 = texto(outra), m = ESCOLHA[c.id];
    G.registra(c.id, {
      pal: [forte, t1, outra, t2],
      sym: `<g transform="translate(0 -5)">${ICONE[m](t1)}</g><text y="22" text-anchor="middle" font-size="9" font-weight="800" fill="${t1}" font-family="system-ui" letter-spacing="1">${c.short}</text>`,
      deco: () => fila(5, (i) => `<g class="dk" style="--k:${i}" transform="translate(${214 + i * 36} ${52 + (i % 2) * 14}) scale(.9)">${ICONE[m](t1)}</g>`),
    });
  }
})();
