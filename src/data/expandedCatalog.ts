import type {
  CatalogGeneration,
  CatalogMake,
  CatalogModel,
  CatalogPowertrain,
  CatalogVersion,
} from './catalogData';

type Tx = CatalogPowertrain['transmissionType'];
type Fuel = CatalogPowertrain['fuelType'];

function slug(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Crea una motorización verificada con cálculo automático de kW si no se especifica */
function pt(
  name: string,
  engineCode: string,
  displacementCc: string,
  powerHp: string,
  transmissionType: Tx,
  gearsCount: string,
  fuelType: Fuel,
  yearStart: number,
  yearEnd: number
): CatalogPowertrain {
  const hpNum = parseInt(powerHp, 10);
  const powerKw = Number.isNaN(hpNum) ? '' : String(Math.round(hpNum * 0.7355));
  return {
    id: `pt-${slug(name)}-${yearStart}`,
    name,
    engineCode,
    displacementCc,
    powerHp,
    powerKw,
    transmissionType,
    gearsCount,
    fuelType,
    yearStart,
    yearEnd,
    verified: true,
  };
}

function ver(name: string, powertrains: CatalogPowertrain[]): CatalogVersion {
  return {
    id: `ver-${slug(name)}`,
    name,
    verified: true,
    powertrains,
  };
}

function gen(
  name: string,
  yearStart: number,
  yearEnd: number,
  versions: CatalogVersion[]
): CatalogGeneration {
  return {
    id: `gen-${slug(name)}-${yearStart}`,
    name,
    yearStart,
    yearEnd,
    verified: true,
    versions,
  };
}

function mod(name: string, generations: CatalogGeneration[]): CatalogModel {
  return {
    id: `mod-${slug(name)}`,
    name,
    verified: true,
    generations,
  };
}

function mk(name: string, models: CatalogModel[]): CatalogMake {
  return {
    id: `make-${slug(name)}`,
    name,
    verified: true,
    models: [...models].sort((a, b) => a.name.localeCompare(b.name, 'es')),
  };
}

export const EXPANDED_CATALOG_MAKES: CatalogMake[] = [
  mk('Abarth', [
    mod('500 / 595 / 695', [
      gen('Serie 3 / Serie 4 (2008–2024)', 2008, 2024, [
        ver('500 / 595 Base', [
          pt('1.4 T-Jet 135 CV', '312A1000', '1368', '135', 'manual', '5', 'gasolina', 2008, 2016),
          pt('1.4 T-Jet 145 CV', '312B4000', '1368', '145', 'manual', '5', 'gasolina', 2016, 2024),
        ]),
        ver('595 Turismo / Competizione', [
          pt('1.4 T-Jet 165 CV', '312B3000', '1368', '165', 'manual', '5', 'gasolina', 2016, 2024),
          pt('1.4 T-Jet 180 CV Garrett', '312A3000', '1368', '180', 'manual', '5', 'gasolina', 2015, 2024),
        ]),
      ]),
    ]),
    mod('124 Spider', [
      gen('NF (2016–2019)', 2016, 2019, [
        ver('124 Spider', [
          pt('1.4 MultiAir 170 CV', '55263623', '1368', '170', 'manual', '6', 'gasolina', 2016, 2019),
        ]),
      ]),
    ]),
    mod('Punto / Grande Punto', [
      gen('199 (2007–2014)', 2007, 2014, [
        ver('Grande Punto / Evo', [
          pt('1.4 T-Jet 155 CV', '199A8000', '1368', '155', 'manual', '6', 'gasolina', 2007, 2010),
          pt('1.4 MultiAir 165 CV', '955A8000', '1368', '165', 'manual', '6', 'gasolina', 2010, 2014),
        ]),
      ]),
    ]),
  ]),

  mk('Alfa Romeo', [
    mod('33', [
      gen('905 / 907 (1983–1995)', 1983, 1995, [
        ver('1.5 / 1.7 Boxer', [
          pt('1.5 TI 105 CV Boxer', 'AR30587', '1490', '105', 'manual', '5', 'gasolina', 1983, 1994),
          pt('1.7 16V QV 137 CV Boxer', 'AR30746', '1712', '137', 'manual', '5', 'gasolina', 1990, 1995),
        ]),
      ]),
    ]),
    mod('75', [
      gen('162B (1985–1992)', 1985, 1992, [
        ver('Twin Spark / America', [
          pt('2.0 Twin Spark 148 CV', 'AR06224', '1962', '148', 'manual', '5', 'gasolina', 1987, 1992),
          pt('3.0 V6 America 188 CV Busso', 'AR06124', '2959', '188', 'manual', '5', 'gasolina', 1987, 1992),
        ]),
      ]),
    ]),
    mod('147', [
      gen('937 (2000–2010)', 2000, 2010, [
        ver('Progression / Distinctive', [
          pt('1.6 Twin Spark 105 CV', 'AR37203', '1598', '105', 'manual', '5', 'gasolina', 2000, 2010),
          pt('1.9 JTD 115 CV', '937A2000', '1910', '115', 'manual', '5', 'diesel', 2001, 2006),
          pt('1.9 JTDm 150 CV', '937A5000', '1910', '150', 'manual', '6', 'diesel', 2005, 2010),
        ]),
        ver('GTA', [
          pt('3.2 V6 24V 250 CV Busso', '932A000', '3179', '250', 'manual', '6', 'gasolina', 2002, 2006),
        ]),
      ]),
    ]),
    mod('156', [
      gen('932 (1997–2005)', 1997, 2005, [
        ver('Berlina / Sportwagon', [
          pt('2.0 Twin Spark 155 CV', 'AR32301', '1970', '155', 'manual', '5', 'gasolina', 1997, 2002),
          pt('1.9 JTD 115 CV', '937A2000', '1910', '115', 'manual', '5', 'diesel', 2001, 2005),
          pt('2.5 V6 24V 190 CV Busso', 'AR32401', '2492', '190', 'manual', '6', 'gasolina', 1997, 2005),
        ]),
      ]),
    ]),
    mod('159', [
      gen('939 (2005–2011)', 2005, 2011, [
        ver('Distinctive / TI', [
          pt('1.9 JTDm 150 CV', '939A2000', '1910', '150', 'manual', '6', 'diesel', 2005, 2010),
          pt('2.0 JTDm 170 CV', '939B3000', '1956', '170', 'manual', '6', 'diesel', 2009, 2011),
          pt('1.75 TBi 200 CV', '939B1000', '1742', '200', 'manual', '6', 'gasolina', 2009, 2011),
        ]),
      ]),
    ]),
    mod('Giulia', [
      gen('952 (2016–2026)', 2016, 2026, [
        ver('Super / Veloce', [
          pt('2.2 JTDm 160 CV Auto', '55271838', '2143', '160', 'automatic', '8', 'diesel', 2016, 2025),
          pt('2.0 Turbo 200 CV Auto', '55273835', '1995', '200', 'automatic', '8', 'gasolina', 2016, 2025),
          pt('2.0 Turbo 280 CV Q4', '55273835', '1995', '280', 'automatic', '8', 'gasolina', 2016, 2026),
        ]),
        ver('Quadrifoglio', [
          pt('2.9 V6 Bi-Turbo 510 CV', '670050436', '2891', '510', 'automatic', '8', 'gasolina', 2016, 2026),
        ]),
      ]),
    ]),
    mod('Giulietta', [
      gen('940 (2010–2020)', 2010, 2020, [
        ver('Progression / Distinctive / QV', [
          pt('1.4 TB MultiAir 170 CV', '940A2000', '1368', '170', 'manual', '6', 'gasolina', 2010, 2018),
          pt('1.6 JTDm 120 CV', '55260384', '1598', '120', 'manual', '6', 'diesel', 2015, 2020),
          pt('1.75 TBi 235 CV QV', '940A1000', '1742', '235', 'manual', '6', 'gasolina', 2010, 2014),
        ]),
      ]),
    ]),
    mod('GT', [
      gen('937 (2003–2010)', 2003, 2010, [
        ver('Coupé', [
          pt('1.9 JTD 150 CV', '937A5000', '1910', '150', 'manual', '6', 'diesel', 2003, 2010),
          pt('3.2 V6 24V 240 CV Busso', '936A000', '3179', '240', 'manual', '6', 'gasolina', 2003, 2007),
        ]),
      ]),
    ]),
    mod('GTV / Spider', [
      gen('916 (1995–2005)', 1995, 2005, [
        ver('Twin Spark / V6', [
          pt('2.0 Twin Spark 150 CV', 'AR16201', '1970', '150', 'manual', '5', 'gasolina', 1995, 2005),
          pt('3.0 V6 24V 220 CV Busso', 'AR16102', '2959', '220', 'manual', '6', 'gasolina', 1997, 2003),
        ]),
      ]),
    ]),
    mod('Stelvio', [
      gen('949 (2017–2026)', 2017, 2026, [
        ver('Super / Veloce', [
          pt('2.2 JTDm 210 CV Q4', '55271838', '2143', '210', 'automatic', '8', 'diesel', 2017, 2026),
          pt('2.0 Turbo 280 CV Q4', '55273835', '1995', '280', 'automatic', '8', 'gasolina', 2017, 2026),
        ]),
      ]),
    ]),
  ]),

  mk('Audi', [
    mod('80 / 90 / Coupé', [
      gen('B3 / B4 (1986–1996)', 1986, 1996, [
        ver('Berlina / Avant / Coupé', [
          pt('1.9 TDI 90 CV', '1Z', '1896', '90', 'manual', '5', 'diesel', 1991, 1996),
          pt('2.0 E 115 CV', 'ABK', '1984', '115', 'manual', '5', 'gasolina', 1991, 1996),
          pt('2.3 E 5 cilindros 133 CV', 'NG', '2309', '133', 'manual', '5', 'gasolina', 1988, 1995),
          pt('2.2 Turbo S2 220 CV', '3B', '2226', '220', 'manual', '5', 'gasolina', 1990, 1995),
        ]),
      ]),
    ]),
    mod('A1', [
      gen('8X (2010–2018)', 2010, 2018, [
        ver('Attraction / Ambition / S-Line', [
          pt('1.2 TFSI 86 CV', 'CBZA', '1197', '86', 'manual', '5', 'gasolina', 2010, 2015),
          pt('1.4 TFSI 122 CV', 'CAXA', '1390', '122', 'manual', '6', 'gasolina', 2010, 2015),
          pt('1.6 TDI 105 CV', 'CAYC', '1598', '105', 'manual', '5', 'diesel', 2010, 2015),
        ]),
      ]),
      gen('GB (2018–2026)', 2018, 2026, [
        ver('Sportback', [
          pt('30 TFSI 110 CV', 'DLAA', '999', '110', 'manual', '6', 'gasolina', 2018, 2026),
          pt('35 TFSI 150 CV S tronic', 'DADA', '1498', '150', 'semi_auto', '7', 'gasolina', 2018, 2026),
        ]),
      ]),
    ]),
    mod('A3', [
      gen('8L (1996–2003)', 1996, 2003, [
        ver('Ambition / S3', [
          pt('1.9 TDI 110 CV', 'AHF', '1896', '110', 'manual', '5', 'diesel', 1997, 2002),
          pt('1.9 TDI 130 CV', 'ASZ', '1896', '130', 'manual', '6', 'diesel', 2000, 2003),
          pt('1.8T 20V 150 CV', 'AGU', '1781', '150', 'manual', '5', 'gasolina', 1996, 2003),
          pt('1.8T S3 210 CV Quattro', 'APY', '1781', '210', 'manual', '6', 'gasolina', 1999, 2003),
        ]),
      ]),
      gen('8P (2003–2012)', 2003, 2012, [
        ver('Ambition / S-Line / S3', [
          pt('1.9 TDI 105 CV', 'BKC', '1896', '105', 'manual', '5', 'diesel', 2003, 2010),
          pt('2.0 TDI 140 CV', 'BKD', '1968', '140', 'manual', '6', 'diesel', 2003, 2012),
          pt('2.0 TFSI 200 CV', 'AXX', '1984', '200', 'manual', '6', 'gasolina', 2004, 2012),
          pt('2.0 TFSI S3 265 CV', 'BHZ', '1984', '265', 'manual', '6', 'gasolina', 2006, 2012),
        ]),
      ]),
      gen('8V / 8Y (2012–2026)', 2012, 2026, [
        ver('Sportback / Sedan / S3', [
          pt('1.6 TDI 110 CV', 'CRKB', '1598', '110', 'manual', '6', 'diesel', 2013, 2020),
          pt('2.0 TDI 150 CV', 'CRBC', '1968', '150', 'manual', '6', 'diesel', 2012, 2026),
          pt('1.5 TFSI 150 CV S tronic', 'DADA', '1498', '150', 'semi_auto', '7', 'gasolina', 2017, 2026),
          pt('2.0 TFSI S3 310 CV Quattro', 'DNFC', '1984', '310', 'semi_auto', '7', 'gasolina', 2016, 2026),
        ]),
      ]),
    ]),
    mod('A4', [
      gen('B5 / B6 / B7 (1994–2008)', 1994, 2008, [
        ver('Berlina / Avant', [
          pt('1.9 TDI 130 CV', 'AWX', '1896', '130', 'manual', '5', 'diesel', 2000, 2004),
          pt('1.8T 163 CV', 'BFB', '1781', '163', 'manual', '5', 'gasolina', 2002, 2008),
          pt('2.0 TDI 140 CV', 'BLB', '1968', '140', 'manual', '6', 'diesel', 2004, 2008),
        ]),
      ]),
      gen('B8 / B9 (2008–2025)', 2008, 2025, [
        ver('S-Line / Avant', [
          pt('2.0 TDI 143 CV', 'CAGA', '1968', '143', 'manual', '6', 'diesel', 2008, 2015),
          pt('2.0 TDI 150 CV S tronic', 'DEUA', '1968', '150', 'semi_auto', '7', 'diesel', 2015, 2025),
          pt('2.0 TFSI 190 CV S tronic', 'CVKB', '1984', '190', 'semi_auto', '7', 'gasolina', 2015, 2025),
        ]),
      ]),
    ]),
    mod('A5', [
      gen('8T / F5 (2007–2025)', 2007, 2025, [
        ver('Coupé / Sportback', [
          pt('2.0 TDI 177 CV', 'CGLC', '1968', '177', 'manual', '6', 'diesel', 2011, 2016),
          pt('3.0 TDI 245 CV Quattro', 'CDUC', '2967', '245', 'semi_auto', '7', 'diesel', 2011, 2016),
          pt('2.0 TFSI 211 CV', 'CDNC', '1984', '211', 'manual', '6', 'gasolina', 2008, 2016),
        ]),
      ]),
    ]),
    mod('A6', [
      gen('C5 / C6 / C7 / C8 (1997–2026)', 1997, 2026, [
        ver('Berlina / Avant / Allroad', [
          pt('2.0 TDI 177 CV', 'CGLC', '1968', '177', 'manual', '6', 'diesel', 2011, 2018),
          pt('3.0 TDI 245 CV Quattro', 'CDUC', '2967', '245', 'semi_auto', '7', 'diesel', 2011, 2018),
          pt('40 TDI 204 CV S tronic', 'DFBA', '1968', '204', 'semi_auto', '7', 'diesel', 2018, 2026),
        ]),
      ]),
    ]),
    mod('Q3', [
      gen('8U / F3 (2011–2026)', 2011, 2026, [
        ver('S-Line / Sportback', [
          pt('2.0 TDI 150 CV', 'DFGA', '1968', '150', 'manual', '6', 'diesel', 2014, 2026),
          pt('35 TFSI 150 CV S tronic', 'DADA', '1498', '150', 'semi_auto', '7', 'gasolina', 2018, 2026),
        ]),
      ]),
    ]),
    mod('Q5', [
      gen('8R / FY (2008–2026)', 2008, 2026, [
        ver('Quattro / S-Line', [
          pt('2.0 TDI 170 CV Quattro', 'CAHA', '1968', '170', 'manual', '6', 'diesel', 2008, 2016),
          pt('40 TDI 190 CV Quattro S tronic', 'DETA', '1968', '190', 'semi_auto', '7', 'diesel', 2017, 2026),
        ]),
      ]),
    ]),
    mod('TT', [
      gen('8N (1998–2006)', 1998, 2006, [
        ver('Coupé / Roadster', [
          pt('1.8T 180 CV', 'AJQ', '1781', '180', 'manual', '5', 'gasolina', 1998, 2006),
          pt('1.8T 225 CV Quattro', 'BAM', '1781', '225', 'manual', '6', 'gasolina', 1999, 2006),
        ]),
      ]),
      gen('8J / 8S (2006–2023)', 2006, 2023, [
        ver('Coupé / Roadster / TTS', [
          pt('2.0 TFSI 200 CV', 'BWA', '1984', '200', 'manual', '6', 'gasolina', 2006, 2014),
          pt('2.0 TFSI 230 CV S tronic', 'CHHC', '1984', '230', 'semi_auto', '6', 'gasolina', 2014, 2023),
        ]),
      ]),
    ]),
  ]),

  mk('Austin / Rover', [
    mod('Mini Clásico', [
      gen('Mk1–Mk7 (1959–2000)', 1959, 2000, [
        ver('850 / 1000 / 1275 Cooper', [
          pt('1.0 42 CV Carburación', '99H', '998', '42', 'manual', '4', 'gasolina', 1967, 1992),
          pt('1.3 Cooper 63 CV', '12A2D', '1275', '63', 'manual', '4', 'gasolina', 1990, 2000),
        ]),
      ]),
    ]),
    mod('Rover 200 / 25 / 45 / 75', [
      gen('1990–2005', 1990, 2005, [
        ver('Serie 200 / 25 / 75', [
          pt('1.4 16V 103 CV K-Series', '14K4F', '1396', '103', 'manual', '5', 'gasolina', 1995, 2005),
          pt('2.0 CDT 116 CV BMW', 'M47R', '1951', '116', 'manual', '5', 'diesel', 1999, 2005),
        ]),
      ]),
    ]),
  ]),

  mk('BMW', [
    mod('2002', [
      gen('E10 (1968–1976)', 1968, 1976, [
        ver('2002 / 2002 tii', [
          pt('2.0 100 CV Carburación', 'M10B20', '1990', '100', 'manual', '4', 'gasolina', 1968, 1976),
          pt('2.0 tii 130 CV Inyección', 'M10B20', '1990', '130', 'manual', '4', 'gasolina', 1971, 1975),
        ]),
      ]),
    ]),
    mod('Serie 1', [
      gen('E87 / E81 / E82 (2004–2013)', 2004, 2013, [
        ver('118d / 120d / 130i / 135i', [
          pt('118d 2.0 143 CV', 'N47D20', '1995', '143', 'manual', '6', 'diesel', 2007, 2012),
          pt('120d 2.0 163 CV', 'M47D20', '1995', '163', 'manual', '6', 'diesel', 2004, 2007),
          pt('120d 2.0 177 CV', 'N47D20', '1995', '177', 'manual', '6', 'diesel', 2007, 2012),
          pt('130i 3.0 265 CV', 'N52B30', '2996', '265', 'manual', '6', 'gasolina', 2005, 2011),
        ]),
      ]),
      gen('F20 / F40 (2011–2026)', 2011, 2026, [
        ver('118i / 118d / M140i', [
          pt('118d 2.0 150 CV', 'B47D20', '1995', '150', 'manual', '6', 'diesel', 2015, 2025),
          pt('118i 1.5 136 CV', 'B38A15', '1499', '136', 'manual', '6', 'gasolina', 2015, 2025),
          pt('M140i 3.0 340 CV Auto', 'B58B30', '2998', '340', 'automatic', '8', 'gasolina', 2016, 2019),
        ]),
      ]),
    ]),
    mod('Serie 2', [
      gen('F22 / G42 (2014–2026)', 2014, 2026, [
        ver('Coupé / M2', [
          pt('220d 2.0 190 CV Auto', 'B47D20', '1995', '190', 'automatic', '8', 'diesel', 2014, 2024),
          pt('M240i 3.0 340 CV', 'B58B30', '2998', '340', 'automatic', '8', 'gasolina', 2016, 2026),
          pt('M2 3.0 370 CV', 'N55B30', '2979', '370', 'manual', '6', 'gasolina', 2016, 2018),
        ]),
      ]),
    ]),
    mod('Serie 3', [
      gen('E30 (1982–1994)', 1982, 1994, [
        ver('318i / 320i / 325i / M3', [
          pt('318is 1.8 16V 136 CV', 'M42B18', '1796', '136', 'manual', '5', 'gasolina', 1989, 1991),
          pt('325i 2.5 170 CV', 'M20B25', '2494', '170', 'manual', '5', 'gasolina', 1985, 1993),
          pt('M3 2.3 195 CV', 'S14B23', '2302', '195', 'manual', '5', 'gasolina', 1986, 1991),
        ]),
      ]),
      gen('E36 (1990–2000)', 1990, 2000, [
        ver('Berlina / Coupé / Compact / Cabrio', [
          pt('318is 1.8 140 CV', 'M42B18', '1796', '140', 'manual', '5', 'gasolina', 1992, 1998),
          pt('325i 2.5 192 CV', 'M50B25', '2494', '192', 'manual', '5', 'gasolina', 1991, 1995),
          pt('328i 2.8 193 CV', 'M52B28', '2793', '193', 'manual', '5', 'gasolina', 1995, 1999),
          pt('M3 3.2 321 CV', 'S50B32', '3201', '321', 'manual', '6', 'gasolina', 1995, 1999),
        ]),
      ]),
      gen('E46 (1998–2006)', 1998, 2006, [
        ver('Berlina / Coupé / Touring / Compact', [
          pt('320d 2.0 136 CV', 'M47D20', '1951', '136', 'manual', '5', 'diesel', 1998, 2001),
          pt('320d 2.0 150 CV', 'M47TUD20', '1995', '150', 'manual', '6', 'diesel', 2001, 2006),
          pt('325i 2.5 192 CV', 'M54B25', '2494', '192', 'manual', '5', 'gasolina', 2000, 2006),
          pt('330i 3.0 231 CV', 'M54B30', '2979', '231', 'manual', '5', 'gasolina', 2000, 2006),
          pt('330d 3.0 204 CV', 'M57TUD30', '2993', '204', 'manual', '6', 'diesel', 2003, 2006),
          pt('M3 3.2 343 CV', 'S54B32', '3246', '343', 'manual', '6', 'gasolina', 2000, 2006),
        ]),
      ]),
      gen('E90 / E92 (2005–2013)', 2005, 2013, [
        ver('Berlina / Coupé / Touring', [
          pt('320d 2.0 163 CV', 'M47TUD20', '1995', '163', 'manual', '6', 'diesel', 2005, 2007),
          pt('320d 2.0 177 CV', 'N47D20', '1995', '177', 'manual', '6', 'diesel', 2007, 2012),
          pt('330d 3.0 231 CV', 'M57D30', '2993', '231', 'automatic', '6', 'diesel', 2005, 2008),
          pt('335i 3.0 Bi-Turbo 306 CV', 'N54B30', '2979', '306', 'manual', '6', 'gasolina', 2006, 2010),
        ]),
      ]),
      gen('F30 / G20 (2012–2026)', 2012, 2026, [
        ver('Berlina / Touring', [
          pt('320d 2.0 190 CV Auto', 'B47D20', '1995', '190', 'automatic', '8', 'diesel', 2015, 2026),
          pt('330i 2.0 258 CV Auto', 'B48B20', '1998', '258', 'automatic', '8', 'gasolina', 2019, 2026),
        ]),
      ]),
    ]),
    mod('Serie 4', [
      gen('F32 / F36 / G22 (2013–2026)', 2013, 2026, [
        ver('Coupé / Gran Coupé / Cabrio', [
          pt('420d 2.0 190 CV Auto', 'B47D20', '1995', '190', 'automatic', '8', 'diesel', 2014, 2026),
          pt('430i 2.0 252 CV Auto', 'B48B20', '1998', '252', 'automatic', '8', 'gasolina', 2016, 2026),
        ]),
      ]),
    ]),
    mod('Serie 5', [
      gen('E34 / E39 (1988–2003)', 1988, 2003, [
        ver('525i / 530d / 540i / M5', [
          pt('525i 2.5 192 CV', 'M50B25', '2494', '192', 'manual', '5', 'gasolina', 1990, 2003),
          pt('530d 3.0 193 CV', 'M57D30', '2926', '193', 'automatic', '5', 'diesel', 1998, 2003),
          pt('540i 4.4 V8 286 CV', 'M62B44', '4398', '286', 'automatic', '5', 'gasolina', 1996, 2003),
        ]),
      ]),
      gen('E60 / F10 / G30 (2003–2025)', 2003, 2025, [
        ver('Berlina / Touring', [
          pt('520d 2.0 190 CV Auto', 'B47D20', '1995', '190', 'automatic', '8', 'diesel', 2014, 2025),
          pt('530d 3.0 258 CV Auto', 'N57D30', '2993', '258', 'automatic', '8', 'diesel', 2011, 2023),
        ]),
      ]),
    ]),
    mod('X1 / X3 / X5', [
      gen('X1 / X3 / X5 (2000–2026)', 2000, 2026, [
        ver('sDrive / xDrive', [
          pt('18d 2.0 150 CV', 'B47D20', '1995', '150', 'automatic', '8', 'diesel', 2015, 2026),
          pt('20d 2.0 190 CV xDrive', 'B47D20', '1995', '190', 'automatic', '8', 'diesel', 2014, 2026),
          pt('30d 3.0 258 CV xDrive', 'N57D30', '2993', '258', 'automatic', '8', 'diesel', 2013, 2026),
        ]),
      ]),
    ]),
    mod('Z3 / Z4', [
      gen('E36/7 / E85 / E89 (1995–2016)', 1995, 2016, [
        ver('Roadster / Coupé', [
          pt('1.9 140 CV', 'M44B19', '1895', '140', 'manual', '5', 'gasolina', 1995, 2002),
          pt('2.8 193 CV', 'M52B28', '2793', '193', 'manual', '5', 'gasolina', 1997, 2000),
          pt('3.0i 231 CV', 'M54B30', '2979', '231', 'manual', '6', 'gasolina', 2000, 2008),
        ]),
      ]),
    ]),
  ]),

  mk('Chevrolet', [
    mod('Aveo / Cruze / Spark', [
      gen('2006–2016', 2006, 2016, [
        ver('LS / LT / LTZ', [
          pt('1.2 84 CV', 'B12D1', '1206', '84', 'manual', '5', 'gasolina', 2008, 2015),
          pt('1.6 124 CV', 'F16D4', '1598', '124', 'manual', '5', 'gasolina', 2009, 2015),
          pt('2.0 VCDi 163 CV', 'Z20D1', '1998', '163', 'manual', '6', 'diesel', 2010, 2015),
        ]),
      ]),
    ]),
    mod('Camaro', [
      gen('3ª Generación (1982–1992)', 1982, 1992, [
        ver('Z28 / IROC-Z / RS', [
          pt('5.0 V8 TPI 215 CV', 'LB9', '5001', '215', 'automatic', '4', 'gasolina', 1985, 1992),
          pt('5.7 V8 TPI 240 CV', 'L98', '5733', '240', 'automatic', '4', 'gasolina', 1987, 1992),
        ]),
      ]),
      gen('4ª Generación (1993–2002)', 1993, 2002, [
        ver('Base V6 / Z28 / SS', [
          pt('3.8 V6 200 CV', 'L36', '3791', '200', 'automatic', '4', 'gasolina', 1995, 2002),
          pt('5.7 V8 LT1 275 CV', 'LT1', '5733', '275', 'automatic', '4', 'gasolina', 1993, 1997),
          pt('5.7 V8 LS1 305 CV', 'LS1', '5665', '305', 'manual', '6', 'gasolina', 1998, 2002),
        ]),
      ]),
      gen('5ª / 6ª Generación (2010–2024)', 2010, 2024, [
        ver('LT / SS / ZL1', [
          pt('3.6 V6 323 CV Auto', 'LFX', '3564', '323', 'automatic', '6', 'gasolina', 2010, 2015),
          pt('6.2 V8 SS 432 CV', 'LS3', '6162', '432', 'manual', '6', 'gasolina', 2010, 2015),
          pt('6.2 V8 SS 453 CV', 'LT1', '6162', '453', 'automatic', '8', 'gasolina', 2016, 2024),
        ]),
      ]),
    ]),
    mod('Corvette', [
      gen('C3 / C4 / C5 / C6 (1968–2013)', 1968, 2013, [
        ver('Stingray / Coupé / Z06', [
          pt('5.7 V8 350 ci 200 CV', 'L48', '5733', '200', 'automatic', '3', 'gasolina', 1968, 1982),
          pt('5.7 V8 LS1 345 CV', 'LS1', '5665', '345', 'manual', '6', 'gasolina', 1997, 2004),
          pt('6.2 V8 LS3 437 CV', 'LS3', '6162', '437', 'manual', '6', 'gasolina', 2008, 2013),
        ]),
      ]),
    ]),
  ]),

  mk('Chrysler / Dodge', [
    mod('300C / PT Cruiser / Voyager', [
      gen('2000–2011', 2000, 2011, [
        ver('CRD / HEMI', [
          pt('2.2 CRD 150 CV', 'EDJ', '2148', '150', 'manual', '5', 'diesel', 2002, 2010),
          pt('3.0 CRD 218 CV Auto', 'OM642', '2987', '218', 'automatic', '5', 'diesel', 2005, 2011),
          pt('5.7 V8 HEMI 340 CV Auto', 'EZB', '5654', '340', 'automatic', '5', 'gasolina', 2004, 2010),
        ]),
      ]),
    ]),
    mod('Challenger / Charger / RAM', [
      gen('2008–2024', 2008, 2024, [
        ver('SXT / R/T / SRT', [
          pt('3.6 V6 Pentastar 305 CV', 'ERB', '3604', '305', 'automatic', '8', 'gasolina', 2011, 2023),
          pt('5.7 V8 HEMI 375 CV', 'EZH', '5654', '375', 'automatic', '8', 'gasolina', 2009, 2024),
        ]),
      ]),
    ]),
  ]),

  mk('Citroën', [
    mod('2CV', [
      gen('2CV4 / 2CV6 (1948–1990)', 1948, 1990, [
        ver('Special / Club / Charleston', [
          pt('602 cc 29 CV Bicilíndrico', 'M28/1', '602', '29', 'manual', '4', 'gasolina', 1970, 1990),
        ]),
      ]),
    ]),
    mod('AX / ZX / BX', [
      gen('1982–1998', 1982, 1998, [
        ver('GT / Sport / Volcane / 16V', [
          pt('1.4 GT 85 CV', 'TU3S', '1360', '85', 'manual', '5', 'gasolina', 1987, 1995),
          pt('1.9 D 71 CV', 'XUD9', '1905', '71', 'manual', '5', 'diesel', 1986, 1998),
          pt('1.9 TD 92 CV', 'XUD9TE', '1905', '92', 'manual', '5', 'diesel', 1992, 1998),
        ]),
      ]),
    ]),
    mod('Berlingo / C15', [
      gen('C15 (1984–2005)', 1984, 2005, [
        ver('Furgón / Top', [
          pt('1.8 D 60 CV', 'XUD7', '1769', '60', 'manual', '5', 'diesel', 1986, 2000),
          pt('1.9 D 70 CV', 'DW8', '1868', '70', 'manual', '5', 'diesel', 2000, 2005),
        ]),
      ]),
      gen('Berlingo I / II / III (1996–2026)', 1996, 2026, [
        ver('Multispace / Furgón', [
          pt('2.0 HDi 90 CV', 'DW10TD', '1997', '90', 'manual', '5', 'diesel', 1999, 2008),
          pt('1.6 HDi 92 CV', 'DV6TED4', '1560', '92', 'manual', '5', 'diesel', 2005, 2016),
          pt('1.5 BlueHDi 100 CV', 'DV5RD', '1499', '100', 'manual', '6', 'diesel', 2018, 2026),
        ]),
      ]),
    ]),
    mod('C2 / C3', [
      gen('C2 / C3 I / II (2002–2016)', 2002, 2016, [
        ver('SX / Exclusive / VTR / VTS', [
          pt('1.4 HDi 70 CV', 'DV4TD', '1398', '70', 'manual', '5', 'diesel', 2002, 2015),
          pt('1.6 16V VTS 125 CV', 'TU5JP4S', '1587', '125', 'manual', '5', 'gasolina', 2004, 2009),
        ]),
      ]),
      gen('C3 III / IV (2016–2026)', 2016, 2026, [
        ver('Feel / Shine', [
          pt('1.2 PureTech 82 CV', 'EB2', '1199', '82', 'manual', '5', 'gasolina', 2016, 2024),
          pt('1.2 PureTech 110 CV', 'EB2DT', '1199', '110', 'manual', '6', 'gasolina', 2016, 2026),
          pt('1.5 BlueHDi 100 CV', 'DV5RD', '1499', '100', 'manual', '5', 'diesel', 2018, 2025),
        ]),
      ]),
    ]),
    mod('C4 / C4 Cactus / C4 Picasso', [
      gen('I / II / III (2004–2026)', 2004, 2026, [
        ver('VTR / Exclusive / Feel / Shine', [
          pt('1.6 HDi 110 CV', 'DV6TED4', '1560', '110', 'manual', '5', 'diesel', 2004, 2015),
          pt('2.0 HDi 138 CV', 'DW10BTED4', '1997', '138', 'manual', '6', 'diesel', 2004, 2014),
          pt('1.2 PureTech 130 CV', 'EB2DTS', '1199', '130', 'manual', '6', 'gasolina', 2015, 2026),
        ]),
      ]),
    ]),
    mod('C5 / C5 Aircross', [
      gen('I / II / Aircross (2001–2026)', 2001, 2026, [
        ver('SX / Exclusive / Shine', [
          pt('2.0 HDi 140 CV', 'DW10BTED4', '1997', '140', 'manual', '6', 'diesel', 2008, 2015),
          pt('1.5 BlueHDi 130 CV EAT8', 'DV5RC', '1499', '130', 'automatic', '8', 'diesel', 2019, 2026),
        ]),
      ]),
    ]),
    mod('DS (Tiburón) / CX', [
      gen('1955–1991', 1955, 1991, [
        ver('DS 20 / DS 21 / CX GTI', [
          pt('2.1 109 CV', 'DX2', '2175', '109', 'manual', '4', 'gasolina', 1965, 1975),
          pt('2.5 GTI Turbo 168 CV', 'M25/662', '2500', '168', 'manual', '5', 'gasolina', 1984, 1989),
        ]),
      ]),
    ]),
    mod('Saxo', [
      gen('S0 / S1 (1996–2003)', 1996, 2003, [
        ver('SX / VTR / VTS', [
          pt('1.5 D 58 CV', 'TUD5', '1527', '58', 'manual', '5', 'diesel', 1996, 2003),
          pt('1.6 8V VTS 90 / 100 CV', 'TU5JP', '1587', '100', 'manual', '5', 'gasolina', 1996, 2003),
          pt('1.6 16V VTS 120 CV', 'TU5J4', '1587', '120', 'manual', '5', 'gasolina', 1996, 2003),
        ]),
      ]),
    ]),
    mod('Xsara', [
      gen('N1 / N0 (1997–2006)', 1997, 2006, [
        ver('SX / Exclusive / VTS', [
          pt('1.9 TD 90 CV', 'XUD9TE', '1905', '90', 'manual', '5', 'diesel', 1997, 2000),
          pt('2.0 HDi 90 CV', 'DW10TD', '1997', '90', 'manual', '5', 'diesel', 1999, 2006),
          pt('2.0 16V VTS 167 CV', 'XU10J4RS', '1998', '167', 'manual', '5', 'gasolina', 1998, 2004),
        ]),
      ]),
    ]),
  ]),

  mk('Cupra', [
    mod('Formentor', [
      gen('KM (2020–2026)', 2020, 2026, [
        ver('Base / VZ / VZ5', [
          pt('1.5 TSI 150 CV DSG', 'DPCA', '1498', '150', 'semi_auto', '7', 'gasolina', 2020, 2026),
          pt('2.0 TSI VZ 310 CV DSG 4Drive', 'DNFB', '1984', '310', 'semi_auto', '7', 'gasolina', 2020, 2026),
          pt('1.4 e-Hybrid 245 CV DSG', 'DGEA', '1395', '245', 'semi_auto', '6', 'hibrido', 2021, 2026),
        ]),
      ]),
    ]),
    mod('León / Ateca / Born', [
      gen('2018–2026', 2018, 2026, [
        ver('VZ / e-Boost', [
          pt('2.0 TSI 300 CV DSG', 'DNFC', '1984', '300', 'semi_auto', '7', 'gasolina', 2018, 2026),
          pt('Eléctrico 231 CV e-Boost', 'EBJ', '0', '231', 'automatic', '1', 'electrico', 2021, 2026),
        ]),
      ]),
    ]),
  ]),

  mk('Dacia', [
    mod('Duster', [
      gen('I / II / III (2010–2026)', 2010, 2026, [
        ver('Essential / Comfort / Prestige / Extreme', [
          pt('1.5 dCi 110 CV', 'K9K', '1461', '110', 'manual', '6', 'diesel', 2010, 2023),
          pt('1.0 TCe 100 CV ECO-G GLP', 'H4D', '999', '100', 'manual', '6', 'glp', 2020, 2026),
          pt('1.3 TCe 130 CV', 'H5H', '1332', '130', 'manual', '6', 'gasolina', 2019, 2025),
        ]),
      ]),
    ]),
    mod('Sandero / Logan / Jogger', [
      gen('I / II / III (2008–2026)', 2008, 2026, [
        ver('Base / Stepway / Expression', [
          pt('1.5 dCi 90 CV', 'K9K', '1461', '90', 'manual', '5', 'diesel', 2012, 2020),
          pt('0.9 TCe 90 CV', 'H4B', '898', '90', 'manual', '5', 'gasolina', 2013, 2020),
          pt('1.0 TCe 100 CV ECO-G GLP', 'H4D', '999', '100', 'manual', '6', 'glp', 2021, 2026),
        ]),
      ]),
    ]),
  ]),

  mk('Fiat', [
    mod('124 / 127 / 600', [
      gen('Clásicos (1955–1985)', 1955, 1985, [
        ver('Berlina / Sport Spider', [
          pt('903 cc 47 CV', '100GL', '903', '47', 'manual', '4', 'gasolina', 1971, 1983),
          pt('1.8 Twin Cam 118 CV', '132AC', '1756', '118', 'manual', '5', 'gasolina', 1973, 1982),
        ]),
      ]),
    ]),
    mod('500', [
      gen('312 (2007–2026)', 2007, 2026, [
        ver('Pop / Lounge / Dolcevita / 500e', [
          pt('1.2 69 CV Fire', '169A4000', '1242', '69', 'manual', '5', 'gasolina', 2007, 2020),
          pt('1.0 Hybrid 70 CV', '46341162', '999', '70', 'manual', '6', 'hibrido', 2020, 2026),
          pt('1.3 MultiJet 75 CV', '169A1000', '1248', '75', 'manual', '5', 'diesel', 2007, 2015),
        ]),
      ]),
    ]),
    mod('Coupé / Barchetta', [
      gen('175 / 183 (1994–2005)', 1994, 2005, [
        ver('16V / 20V Turbo', [
          pt('1.8 16V 131 CV', '183A1000', '1747', '131', 'manual', '5', 'gasolina', 1995, 2005),
          pt('2.0 20V Turbo 220 CV', '175A3000', '1998', '220', 'manual', '5', 'gasolina', 1996, 2000),
        ]),
      ]),
    ]),
    mod('Panda', [
      gen('141 (1980–2003)', 1980, 2003, [
        ver('45 / 750 / 1000 / 4x4 Sisley', [
          pt('1.0 Fire 45 CV 4x4', '156A2', '999', '45', 'manual', '5', 'gasolina', 1986, 1995),
          pt('1.1 Fire 54 CV 4x4', '176B2', '1108', '54', 'manual', '5', 'gasolina', 1995, 2003),
        ]),
      ]),
      gen('169 / 319 (2003–2026)', 2003, 2026, [
        ver('Active / Dynamic / Cross 4x4 / 100HP', [
          pt('1.2 69 CV', '169A4000', '1242', '69', 'manual', '5', 'gasolina', 2010, 2020),
          pt('1.3 MultiJet 75 CV', '169A1000', '1248', '75', 'manual', '5', 'diesel', 2004, 2018),
          pt('1.4 16V 100HP', '169A3000', '1368', '100', 'manual', '6', 'gasolina', 2006, 2010),
        ]),
      ]),
    ]),
    mod('Punto / Uno / Tipo / Bravo', [
      gen('1983–2024', 1983, 2024, [
        ver('Uno Turbo / Punto GT / Grande Punto / Tipo', [
          pt('1.4 Turbo i.e. 118 CV', '146A8000', '1372', '118', 'manual', '5', 'gasolina', 1989, 1994),
          pt('1.4 GT Turbo 133 CV', '176A4000', '1372', '133', 'manual', '5', 'gasolina', 1993, 1999),
          pt('1.3 MultiJet 90 CV', '199A3000', '1248', '90', 'manual', '6', 'diesel', 2005, 2018),
          pt('1.6 MultiJet 120 CV', '55260384', '1598', '120', 'manual', '6', 'diesel', 2015, 2024),
        ]),
      ]),
    ]),
  ]),

  mk('Ford', [
    mod('Capri / Sierra / Escort', [
      gen('Clásicos (1969–2000)', 1969, 2000, [
        ver('Capri 2.0/2.8i · Escort XR3i/RS · Sierra Cosworth', [
          pt('2.0 Pinto 101 CV', 'NRA', '1993', '101', 'manual', '5', 'gasolina', 1978, 1992),
          pt('2.8i V6 160 CV', 'PRN', '2792', '160', 'manual', '5', 'gasolina', 1981, 1987),
          pt('1.6 XR3i 105 CV', 'LRB', '1597', '105', 'manual', '5', 'gasolina', 1983, 1990),
          pt('2.0 RS Cosworth 204 CV', 'YBB', '1993', '204', 'manual', '5', 'gasolina', 1986, 1993),
        ]),
      ]),
    ]),
    mod('Fiesta', [
      gen('Mk1–Mk5 (1976–2002)', 1976, 2002, [
        ver('XR2 / XR2i / RS Turbo / Zetec', [
          pt('1.6 XR2 96 CV', 'LUB', '1597', '96', 'manual', '5', 'gasolina', 1984, 1989),
          pt('1.6 RS Turbo 133 CV', 'LHA', '1597', '133', 'manual', '5', 'gasolina', 1990, 1992),
        ]),
      ]),
      gen('Mk6 / Mk7 / Mk8 (2002–2023)', 2002, 2023, [
        ver('Trend / Titanium / ST-Line / ST', [
          pt('1.4 TDCi 68 CV', 'F6JA', '1399', '68', 'manual', '5', 'diesel', 2002, 2012),
          pt('1.0 EcoBoost 100 CV', 'SFJA', '998', '100', 'manual', '5', 'gasolina', 2013, 2023),
          pt('1.6 EcoBoost ST 182 CV', 'JTJA', '1596', '182', 'manual', '6', 'gasolina', 2013, 2017),
          pt('1.5 EcoBoost ST 200 CV', 'YZJA', '1497', '200', 'manual', '6', 'gasolina', 2018, 2023),
        ]),
      ]),
    ]),
    mod('Focus', [
      gen('Mk1 / Mk2 (1998–2011)', 1998, 2011, [
        ver('Trend / Ghia / ST / RS', [
          pt('1.6 16V 100 CV Zetec', 'FYDA', '1596', '100', 'manual', '5', 'gasolina', 1998, 2010),
          pt('1.8 TDCi 115 CV', 'F9DA', '1753', '115', 'manual', '5', 'diesel', 2001, 2010),
          pt('2.5 ST 225 CV 5 cil.', 'HYDA', '2521', '225', 'manual', '6', 'gasolina', 2005, 2010),
        ]),
      ]),
      gen('Mk3 / Mk4 (2011–2025)', 2011, 2025, [
        ver('Trend / ST-Line / ST', [
          pt('1.6 TDCi 115 CV', 'T1DA', '1560', '115', 'manual', '6', 'diesel', 2011, 2016),
          pt('1.0 EcoBoost 125 CV', 'M1DA', '998', '125', 'manual', '6', 'gasolina', 2012, 2025),
          pt('2.0 EcoBoost ST 250 CV', 'R9DA', '1999', '250', 'manual', '6', 'gasolina', 2012, 2018),
        ]),
      ]),
    ]),
    mod('Kuga / Puma / Mondeo', [
      gen('2007–2026', 2007, 2026, [
        ver('Titanium / ST-Line', [
          pt('2.0 TDCi 150 CV', 'T7MA', '1997', '150', 'manual', '6', 'diesel', 2014, 2024),
          pt('1.0 EcoBoost MHEV 125 CV', 'B7JA', '999', '125', 'manual', '6', 'hibrido', 2020, 2026),
        ]),
      ]),
    ]),
    mod('Mustang', [
      gen('1ª Generación (1964–1973)', 1964, 1973, [
        ver('Hardtop / Fastback / Convertible', [
          pt('4.7 V8 289 ci 200 CV', 'C-Code', '4727', '200', 'automatic', '3', 'gasolina', 1964, 1968),
          pt('5.0 V8 302 ci 220 CV', 'J-Code', '4949', '220', 'manual', '4', 'gasolina', 1968, 1973),
        ]),
      ]),
      gen('5ª / 6ª / 7ª Generación (2005–2026)', 2005, 2026, [
        ver('EcoBoost / GT V8', [
          pt('2.3 EcoBoost 317 CV', 'H23T', '2261', '317', 'manual', '6', 'gasolina', 2015, 2023),
          pt('4.6 V8 GT 300 CV', '4.6 3V', '4601', '300', 'manual', '5', 'gasolina', 2005, 2010),
          pt('5.0 V8 GT 421 / 450 CV Coyote', 'Coyote', '4951', '450', 'manual', '6', 'gasolina', 2015, 2026),
        ]),
      ]),
    ]),
    mod('Ranger / Transit', [
      gen('2006–2026', 2006, 2026, [
        ver('Wildtrak / Custom / Furgón', [
          pt('2.2 TDCi 150 CV', 'GBVAJQJ', '2198', '150', 'manual', '6', 'diesel', 2011, 2019),
          pt('2.0 EcoBlue 170 CV Auto', 'YN2X', '1996', '170', 'automatic', '10', 'diesel', 2019, 2026),
        ]),
      ]),
    ]),
  ]),

  mk('Honda', [
    mod('Accord / CR-V / HR-V / Jazz', [
      gen('1998–2026', 1998, 2026, [
        ver('i-VTEC / i-CTDi / i-DTEC / e:HEV', [
          pt('2.0 i-VTEC 155 CV', 'K20A6', '1998', '155', 'manual', '5', 'gasolina', 2003, 2015),
          pt('2.2 i-CTDi 140 CV', 'N22A1', '2204', '140', 'manual', '6', 'diesel', 2004, 2012),
          pt('1.6 i-DTEC 120 CV', 'N16A1', '1597', '120', 'manual', '6', 'diesel', 2013, 2020),
        ]),
      ]),
    ]),
    mod('Civic', [
      gen('EG / EK (1991–2000)', 1991, 2000, [
        ver('LSi / ESi / VTi', [
          pt('1.5 LSi 90 CV', 'D15B2', '1493', '90', 'manual', '5', 'gasolina', 1991, 1995),
          pt('1.6 ESi 125 CV VTEC', 'D16Z6', '1590', '125', 'manual', '5', 'gasolina', 1992, 1998),
          pt('1.6 VTi 160 CV DOHC VTEC', 'B16A2', '1595', '160', 'manual', '5', 'gasolina', 1992, 2000),
        ]),
      ]),
      gen('EP / FN / FK (2001–2026)', 2001, 2026, [
        ver('Sport / Executive / Type R', [
          pt('1.8 i-VTEC 140 CV', 'R18A2', '1799', '140', 'manual', '6', 'gasolina', 2006, 2016),
          pt('2.2 i-CTDi 140 CV', 'N22A2', '2204', '140', 'manual', '6', 'diesel', 2006, 2011),
          pt('2.0 Type R EP3 / FN2 200 CV', 'K20A2', '1998', '200', 'manual', '6', 'gasolina', 2001, 2011),
          pt('2.0 Turbo Type R 320 CV', 'K20C1', '1996', '320', 'manual', '6', 'gasolina', 2017, 2026),
        ]),
      ]),
    ]),
    mod('CRX / Prelude / Integra / S2000', [
      gen('1988–2009', 1988, 2009, [
        ver('VTEC / Type R / Roadster', [
          pt('1.6 16V 130 CV', 'D16A9', '1590', '130', 'manual', '5', 'gasolina', 1988, 1992),
          pt('2.2 VTi 185 CV', 'H22A5', '2157', '185', 'manual', '5', 'gasolina', 1993, 2001),
          pt('2.0 VTEC 240 CV S2000', 'F20C', '1997', '240', 'manual', '6', 'gasolina', 1999, 2009),
        ]),
      ]),
    ]),
  ]),

  mk('Hyundai', [
    mod('Coupé', [
      gen('RD / GK (1996–2009)', 1996, 2009, [
        ver('FX / 2.0 / V6', [
          pt('1.6 16V 105 CV', 'G4ED', '1599', '105', 'manual', '5', 'gasolina', 2002, 2009),
          pt('2.0 16V 143 CV', 'G4GC', '1975', '143', 'manual', '5', 'gasolina', 2002, 2009),
          pt('2.7 V6 167 CV', 'G6BA', '2656', '167', 'manual', '6', 'gasolina', 2002, 2008),
        ]),
      ]),
    ]),
    mod('i10 / i20 / i30', [
      gen('2007–2026', 2007, 2026, [
        ver('Klass / Tecno / N-Line / N', [
          pt('1.2 MPI 84 CV', 'G4LA', '1197', '84', 'manual', '5', 'gasolina', 2014, 2025),
          pt('1.0 T-GDi 120 CV', 'G3LC', '998', '120', 'manual', '6', 'gasolina', 2017, 2026),
          pt('1.6 CRDi 115 CV', 'D4FB', '1582', '115', 'manual', '6', 'diesel', 2008, 2020),
          pt('2.0 T-GDi i30 N 275 CV', 'G4KH', '1998', '275', 'manual', '6', 'gasolina', 2017, 2024),
        ]),
      ]),
    ]),
    mod('Tucson / Kona / Santa Fe', [
      gen('2004–2026', 2004, 2026, [
        ver('Klass / Tecno / Style', [
          pt('1.7 CRDi 115 CV', 'D4FD', '1685', '115', 'manual', '6', 'diesel', 2015, 2020),
          pt('1.6 T-GDi 150 CV MHEV', 'G4FP', '1598', '150', 'manual', '6', 'hibrido', 2021, 2026),
          pt('1.6 T-GDi HEV 230 CV Auto', 'G4FT', '1598', '230', 'automatic', '6', 'hibrido', 2021, 2026),
        ]),
      ]),
    ]),
  ]),

  mk('Jaguar', [
    mod('XJ / XJS / XK8 / XF / F-Type', [
      gen('1975–2025', 1975, 2025, [
        ver('Sovereign / R / V8 / Ingenium', [
          pt('4.0 6 cil. 245 CV', 'AJ16', '3980', '245', 'automatic', '4', 'gasolina', 1994, 1997),
          pt('4.2 V8 298 CV Auto', 'AJ34', '4196', '298', 'automatic', '6', 'gasolina', 2002, 2009),
          pt('3.0 V6 D 240 CV Auto', 'AJD-V6', '2993', '240', 'automatic', '6', 'diesel', 2009, 2015),
          pt('3.0 V6 Supercharged 340 CV', 'AJ126', '2995', '340', 'automatic', '8', 'gasolina', 2013, 2020),
        ]),
      ]),
    ]),
  ]),

  mk('Jeep', [
    mod('Cherokee', [
      gen('XJ (1984–2001)', 1984, 2001, [
        ver('Sport / Limited / Country', [
          pt('2.5 TD 116 CV VM', 'ENC', '2499', '116', 'manual', '5', 'diesel', 1995, 2001),
          pt('4.0 i 6L 184 CV Auto', 'ERH', '3960', '184', 'automatic', '4', 'gasolina', 1991, 2001),
        ]),
      ]),
      gen('KJ / KK / KL (2001–2022)', 2001, 2022, [
        ver('Limited / Renegade', [
          pt('2.8 CRD 163 CV Auto', 'ENR', '2776', '163', 'automatic', '5', 'diesel', 2005, 2012),
        ]),
      ]),
    ]),
    mod('Grand Cherokee', [
      gen('ZJ / WJ / WK (1993–2022)', 1993, 2022, [
        ver('Laredo / Limited / Overland', [
          pt('2.7 CRD 163 CV Auto', 'OM612', '2685', '163', 'automatic', '5', 'diesel', 2002, 2005),
          pt('3.0 CRD 218 CV Auto', 'OM642', '2987', '218', 'automatic', '5', 'diesel', 2005, 2010),
          pt('4.7 V8 223 CV Auto', 'EVA', '4701', '223', 'automatic', '5', 'gasolina', 1999, 2004),
        ]),
      ]),
    ]),
    mod('Wrangler / CJ-7', [
      gen('YJ / TJ / JK / JL (1987–2026)', 1987, 2026, [
        ver('Sport / Sahara / Rubicon', [
          pt('4.0 i 6L 177 CV', 'ERH', '3960', '177', 'manual', '5', 'gasolina', 1991, 2006),
          pt('2.8 CRD 200 CV Auto', 'ENS', '2776', '200', 'automatic', '5', 'diesel', 2011, 2018),
          pt('2.0 Turbo 272 CV Auto', 'EC1', '1995', '272', 'automatic', '8', 'gasolina', 2018, 2026),
        ]),
      ]),
    ]),
    mod('Renegade / Compass', [
      gen('2014–2026', 2014, 2026, [
        ver('Longitude / Limited / Trailhawk', [
          pt('1.6 MultiJet 120 CV', '55260384', '1598', '120', 'manual', '6', 'diesel', 2014, 2022),
          pt('1.3 T4 150 CV DDCT', '55282328', '1332', '150', 'semi_auto', '6', 'gasolina', 2019, 2026),
        ]),
      ]),
    ]),
  ]),

  mk('Kia', [
    mod('Ceed / Rio / Picanto', [
      gen('2007–2026', 2007, 2026, [
        ver('Concept / Drive / GT-Line / GT', [
          pt('1.0 T-GDi 120 CV', 'G3LC', '998', '120', 'manual', '6', 'gasolina', 2018, 2026),
          pt('1.6 CRDi 115 CV', 'D4FB', '1582', '115', 'manual', '6', 'diesel', 2012, 2022),
          pt('1.6 T-GDi GT 204 CV', 'G4FJ', '1591', '204', 'semi_auto', '7', 'gasolina', 2019, 2025),
        ]),
      ]),
    ]),
    mod('Sportage / Stonic / Niro / Sorento', [
      gen('2010–2026', 2010, 2026, [
        ver('Drive / Tech / GT-Line', [
          pt('1.7 CRDi 115 CV', 'D4FD', '1685', '115', 'manual', '6', 'diesel', 2011, 2018),
          pt('1.6 GDi HEV 141 CV DCT', 'G4LE', '1580', '141', 'semi_auto', '6', 'hibrido', 2016, 2026),
          pt('1.6 T-GDi HEV 230 CV Auto', 'G4FT', '1598', '230', 'automatic', '6', 'hibrido', 2022, 2026),
        ]),
      ]),
    ]),
  ]),

  mk('Lancia', [
    mod('Delta', [
      gen('831 (1979–1994)', 1979, 1994, [
        ver('GT i.e. / HF Turbo / HF Integrale', [
          pt('1.6 HF Turbo 140 CV', '831B3000', '1585', '140', 'manual', '5', 'gasolina', 1986, 1992),
          pt('2.0 HF Integrale 16V 200 CV', '831D5000', '1995', '200', 'manual', '5', 'gasolina', 1989, 1992),
          pt('2.0 HF Integrale Evo 210 CV', '831E5000', '1995', '210', 'manual', '5', 'gasolina', 1991, 1994),
        ]),
      ]),
    ]),
    mod('Ypsilon / Thema / Fulvia / Beta', [
      gen('1965–2016', 1965, 2016, [
        ver('Coupé / Turbo / Oro', [
          pt('1.3 Coupé 90 CV', '818.303', '1298', '90', 'manual', '5', 'gasolina', 1967, 1976),
          pt('1.2 69 CV', '169A4000', '1242', '69', 'manual', '5', 'gasolina', 2011, 2016),
        ]),
      ]),
    ]),
  ]),

  mk('Land Rover', [
    mod('Defender / Santana Series', [
      gen('Series II/III & Defender 90/110 (1960–2016)', 1960, 2016, [
        ver('90 / 110 / 88 / 109', [
          pt('2.25 Diesel 62 CV', '10J', '2286', '62', 'manual', '4', 'diesel', 1965, 1985),
          pt('2.5 300Tdi 113 CV', '16L', '2495', '113', 'manual', '5', 'diesel', 1994, 1998),
          pt('2.5 Td5 122 CV', '15P', '2495', '122', 'manual', '5', 'diesel', 1998, 2006),
          pt('2.4 Td4 Puma 122 CV', '244DT', '2402', '122', 'manual', '6', 'diesel', 2007, 2011),
        ]),
      ]),
    ]),
    mod('Discovery', [
      gen('I / II / III / IV (1989–2016)', 1989, 2016, [
        ver('300Tdi / Td5 / TDV6', [
          pt('2.5 300Tdi 113 CV', '16L', '2495', '113', 'manual', '5', 'diesel', 1994, 1998),
          pt('2.5 Td5 138 CV', '15P', '2495', '138', 'manual', '5', 'diesel', 1998, 2004),
          pt('3.0 SDV6 256 CV Auto', '306DT', '2993', '256', 'automatic', '8', 'diesel', 2011, 2016),
        ]),
      ]),
    ]),
    mod('Range Rover / Evoque / Freelander', [
      gen('Classic / P38 / L322 / Evoque (1970–2026)', 1970, 2026, [
        ver('Vogue / HSE / Dynamic', [
          pt('3.5 / 3.9 V8 182 CV', '36D', '3947', '182', 'automatic', '4', 'gasolina', 1986, 1995),
          pt('2.2 TD4 150 CV', '224DT', '2179', '150', 'manual', '6', 'diesel', 2011, 2015),
          pt('2.0 TD4 180 CV Auto', '204DTD', '1999', '180', 'automatic', '9', 'diesel', 2015, 2024),
        ]),
      ]),
    ]),
  ]),

  mk('Lexus', [
    mod('IS / CT / GS / NX / RX', [
      gen('1999–2026', 1999, 2026, [
        ver('200 / 250 / 300h / 450h', [
          pt('IS 200 2.0 6L 155 CV', '1G-FE', '1988', '155', 'manual', '6', 'gasolina', 1999, 2005),
          pt('CT 200h 1.8 Hybrid 136 CV', '2ZR-FXE', '1798', '136', 'cvt', '1', 'hibrido', 2011, 2021),
          pt('IS / NX 300h 2.5 Hybrid 223 CV', '2AR-FSE', '2494', '223', 'cvt', '1', 'hibrido', 2013, 2025),
        ]),
      ]),
    ]),
  ]),

  mk('Mazda', [
    mod('Mazda2 / Mazda3 / Mazda6', [
      gen('2003–2026', 2003, 2026, [
        ver('Style / Zenith / MPS', [
          pt('2.0 Skyactiv-G 120 CV', 'PE-VPS', '1998', '120', 'manual', '6', 'gasolina', 2013, 2024),
          pt('2.2 Skyactiv-D 150 CV', 'SH-VPTS', '2191', '150', 'manual', '6', 'diesel', 2013, 2020),
          pt('2.3 DISI Turbo MPS 260 CV', 'L3-VDT', '2261', '260', 'manual', '6', 'gasolina', 2006, 2013),
        ]),
      ]),
    ]),
    mod('CX-3 / CX-30 / CX-5', [
      gen('2012–2026', 2012, 2026, [
        ver('Origin / Evolution / Zenith', [
          pt('2.0 Skyactiv-G 165 CV', 'PE-VPS', '1998', '165', 'manual', '6', 'gasolina', 2015, 2026),
          pt('2.0 e-Skyactiv-X 186 CV', 'HF-VPH', '1998', '186', 'manual', '6', 'hibrido', 2021, 2026),
        ]),
      ]),
    ]),
    mod('MX-5', [
      gen('NA (1989–1997)', 1989, 1997, [
        ver('Roadster', [
          pt('1.6 16V 115 CV', 'B6ZE', '1597', '115', 'manual', '5', 'gasolina', 1989, 1994),
          pt('1.8 16V 131 CV', 'BP-ZE', '1839', '131', 'manual', '5', 'gasolina', 1994, 1997),
        ]),
      ]),
      gen('NB / NC / ND (1998–2026)', 1998, 2026, [
        ver('Roadster / RF', [
          pt('1.6 110 CV (NB)', 'B6ZE', '1597', '110', 'manual', '5', 'gasolina', 1998, 2005),
          pt('1.8 146 CV (NB)', 'BP-Z3', '1839', '146', 'manual', '6', 'gasolina', 2001, 2005),
          pt('2.0 160 CV (NC)', 'LF-VE', '1999', '160', 'manual', '6', 'gasolina', 2005, 2015),
          pt('1.5 Skyactiv-G 132 CV (ND)', 'P5-VPS', '1496', '132', 'manual', '6', 'gasolina', 2015, 2026),
          pt('2.0 Skyactiv-G 184 CV (ND)', 'PE-VPS', '1998', '184', 'manual', '6', 'gasolina', 2018, 2025),
        ]),
      ]),
    ]),
    mod('RX-7 / RX-8', [
      gen('FC / FD / SE3P (1985–2012)', 1985, 2012, [
        ver('Rotativo Wankel', [
          pt('1.3 Turbo 200 CV (FC)', '13B-T', '1308', '200', 'manual', '5', 'gasolina', 1986, 1991),
          pt('1.3 Twin Turbo 240 CV (FD)', '13B-REW', '1308', '240', 'manual', '5', 'gasolina', 1992, 2002),
          pt('1.3 Renesis 231 CV (RX-8)', '13B-MSP', '1308', '231', 'manual', '6', 'gasolina', 2003, 2010),
        ]),
      ]),
    ]),
  ]),

  mk('Mercedes-Benz', [
    mod('190 (W201)', [
      gen('W201 (1982–1993)', 1982, 1993, [
        ver('190D / 190E / 2.3-16 / 2.5-16', [
          pt('190D 2.5 90 CV', 'OM602', '2497', '90', 'manual', '5', 'diesel', 1985, 1993),
          pt('190E 2.0 122 CV', 'M102', '1997', '122', 'manual', '5', 'gasolina', 1982, 1993),
          pt('190E 2.3-16 185 CV Cosworth', 'M102.983', '2299', '185', 'manual', '5', 'gasolina', 1984, 1988),
        ]),
      ]),
    ]),
    mod('Clase A', [
      gen('W176 / W177 (2012–2026)', 2012, 2026, [
        ver('180d / 200d / 200 / AMG', [
          pt('A 180d 1.5 109 CV', 'OM607', '1461', '109', 'manual', '6', 'diesel', 2013, 2018),
          pt('A 200d 2.0 150 CV 8G-DCT', 'OM654q', '1950', '150', 'semi_auto', '8', 'diesel', 2018, 2026),
          pt('A 200 1.3 163 CV 7G-DCT', 'M282', '1332', '163', 'semi_auto', '7', 'gasolina', 2018, 2026),
          pt('A 45 AMG 2.0 381 CV 4MATIC', 'M133', '1991', '381', 'semi_auto', '7', 'gasolina', 2015, 2018),
        ]),
      ]),
    ]),
    mod('Clase C', [
      gen('W202 / W203 / W204 / W205 (1993–2021)', 1993, 2021, [
        ver('Classic / Elegance / Avantgarde / AMG Line', [
          pt('C 220 CDI 150 CV', 'OM646', '2148', '150', 'manual', '6', 'diesel', 2004, 2007),
          pt('C 220 CDI 170 CV', 'OM651', '2143', '170', 'automatic', '7', 'diesel', 2008, 2018),
          pt('C 200 Kompressor 163 CV', 'M271', '1796', '163', 'manual', '6', 'gasolina', 2002, 2007),
          pt('C 63 AMG 6.2 V8 457 CV', 'M156', '6208', '457', 'automatic', '7', 'gasolina', 2008, 2014),
        ]),
      ]),
    ]),
    mod('Clase E', [
      gen('W124 (1984–1996)', 1984, 1996, [
        ver('250D / 300D / 300E / 300CE / 500E', [
          pt('300D 3.0 113 CV', 'OM603', '2996', '113', 'manual', '5', 'diesel', 1985, 1993),
          pt('300E / CE 3.0 180 CV', 'M103', '2960', '180', 'automatic', '4', 'gasolina', 1985, 1992),
          pt('E 320 3.2 220 CV', 'M104', '3199', '220', 'automatic', '4', 'gasolina', 1992, 1996),
        ]),
      ]),
      gen('W210 / W211 / W212 / W213 (1995–2024)', 1995, 2024, [
        ver('Avantgarde / AMG Line', [
          pt('E 220 CDI 170 CV', 'OM646', '2148', '170', 'automatic', '5', 'diesel', 2006, 2015),
          pt('E 320 CDI 224 CV Auto', 'OM642', '2987', '224', 'automatic', '7', 'diesel', 2005, 2009),
          pt('E 220d 2.0 194 CV 9G-Tronic', 'OM654', '1950', '194', 'automatic', '9', 'diesel', 2016, 2024),
        ]),
      ]),
    ]),
    mod('Clase S / SL / SLK / CLK / Clase G', [
      gen('1979–2026', 1979, 2026, [
        ver('Roadster / Coupé / Todoterreno', [
          pt('SLK 230 Kompressor 193 CV', 'M111', '2295', '193', 'manual', '5', 'gasolina', 1996, 2004),
          pt('SL 500 5.0 V8 326 CV (R129)', 'M119', '4973', '326', 'automatic', '4', 'gasolina', 1989, 1998),
          pt('G 300 GD / G 350d', 'OM642', '2987', '245', 'automatic', '7', 'diesel', 2010, 2018),
        ]),
      ]),
    ]),
    mod('Vito / Clase V / Sprinter', [
      gen('W638 / W639 / W447 (1996–2026)', 1996, 2026, [
        ver('Furgón / Tourer / Marco Polo', [
          pt('111 CDI 116 CV', 'OM646', '2148', '116', 'manual', '6', 'diesel', 2006, 2014),
          pt('220d 163 CV 7G-Tronic', 'OM651', '2143', '163', 'automatic', '7', 'diesel', 2014, 2024),
        ]),
      ]),
    ]),
  ]),

  mk('MG', [
    mod('MGB / MGF / TF / ZR / ZS / MG4', [
      gen('1962–2026', 1962, 2026, [
        ver('Roadster / Hatchback / SUV', [
          pt('1.8 95 CV (MGB)', '18G', '1798', '95', 'manual', '4', 'gasolina', 1962, 1980),
          pt('1.8 135 CV (MG TF)', '18K4F', '1796', '135', 'manual', '5', 'gasolina', 2002, 2005),
          pt('1.5 VTi-tech 106 CV (ZS)', '15S4C', '1498', '106', 'manual', '5', 'gasolina', 2021, 2026),
        ]),
      ]),
    ]),
  ]),

  mk('MINI', [
    mod('MINI Hatch / Cabrio', [
      gen('R50 / R53 / R56 / F56 (2001–2026)', 2001, 2026, [
        ver('One / Cooper / Cooper S / JCW', [
          pt('Cooper 1.6 116 CV (R50)', 'W10B16', '1598', '116', 'manual', '5', 'gasolina', 2001, 2006),
          pt('Cooper S 1.6 Compresor 170 CV (R53)', 'W11B16', '1598', '170', 'manual', '6', 'gasolina', 2002, 2006),
          pt('Cooper D 1.6 112 CV (R56)', 'N47C16', '1598', '112', 'manual', '6', 'diesel', 2010, 2013),
          pt('Cooper 1.5 Turbo 136 CV (F56)', 'B38A15', '1499', '136', 'manual', '6', 'gasolina', 2014, 2024),
          pt('Cooper S 2.0 Turbo 192 CV (F56)', 'B48A20', '1998', '192', 'manual', '6', 'gasolina', 2014, 2024),
        ]),
      ]),
    ]),
    mod('Countryman / Clubman', [
      gen('R60 / F60 (2010–2026)', 2010, 2026, [
        ver('Cooper / Cooper D / ALL4', [
          pt('Cooper D 2.0 150 CV', 'B47C20', '1995', '150', 'automatic', '8', 'diesel', 2017, 2024),
        ]),
      ]),
    ]),
  ]),

  mk('Mitsubishi', [
    mod('Eclipse / 3000GT', [
      gen('1990–2000', 1990, 2000, [
        ver('GS / GST / VR-4', [
          pt('2.0 16V 146 CV (GS)', '4G63', '1997', '146', 'manual', '5', 'gasolina', 1992, 1999),
          pt('3.0 V6 Twin Turbo 286 CV (3000GT)', '6G72TT', '2972', '286', 'manual', '6', 'gasolina', 1992, 1999),
        ]),
      ]),
    ]),
    mod('Lancer / Lancer Evolution', [
      gen('Evo IV–X (1996–2016)', 1996, 2016, [
        ver('GSR / MR / Evolution', [
          pt('2.0 Turbo 280 CV (Evo VI–IX)', '4G63T', '1997', '280', 'manual', '5', 'gasolina', 1999, 2007),
          pt('2.0 Turbo 295 CV (Evo X)', '4B11T', '1998', '295', 'manual', '5', 'gasolina', 2008, 2015),
        ]),
      ]),
    ]),
    mod('Montero / Pajero / L200 / ASX', [
      gen('1982–2024', 1982, 2024, [
        ver('GLS / Kaiteki / DID', [
          pt('2.5 TD 99 CV', '4D56T', '2477', '99', 'manual', '5', 'diesel', 1991, 2000),
          pt('2.8 TD 125 CV', '4M40', '2835', '125', 'manual', '5', 'diesel', 1994, 2000),
          pt('3.2 DI-D 160 / 200 CV', '4M41', '3200', '200', 'automatic', '5', 'diesel', 2000, 2018),
        ]),
      ]),
    ]),
  ]),

  mk('Nissan', [
    mod('200SX / Silvia / 300ZX', [
      gen('S13 / S14 / Z32 (1989–2000)', 1989, 2000, [
        ver('Turbo / Twin Turbo', [
          pt('1.8 Turbo 169 CV (S13)', 'CA18DET', '1809', '169', 'manual', '5', 'gasolina', 1989, 1994),
          pt('2.0 Turbo 200 CV (S14)', 'SR20DET', '1998', '200', 'manual', '5', 'gasolina', 1994, 1999),
          pt('3.0 V6 Twin Turbo 283 CV (Z32)', 'VG30DETT', '2960', '283', 'manual', '5', 'gasolina', 1990, 1996),
        ]),
      ]),
    ]),
    mod('350Z / 370Z / GT-R', [
      gen('Z33 / Z34 / R35 (2003–2024)', 2003, 2024, [
        ver('Coupé / Roadster / Nismo', [
          pt('3.5 V6 280 / 313 CV (350Z)', 'VQ35DE', '3498', '280', 'manual', '6', 'gasolina', 2003, 2009),
          pt('3.7 V6 328 CV (370Z)', 'VQ37VHR', '3696', '328', 'manual', '6', 'gasolina', 2009, 2020),
          pt('3.8 V6 Bi-Turbo 550 CV (GT-R)', 'VR38DETT', '3799', '550', 'semi_auto', '6', 'gasolina', 2009, 2022),
        ]),
      ]),
    ]),
    mod('Micra / Almera / Primera', [
      gen('1992–2023', 1992, 2023, [
        ver('GX / Acenta / N-Connecta', [
          pt('1.0 16V 55 CV (K11)', 'CG10DE', '998', '55', 'manual', '5', 'gasolina', 1992, 2002),
          pt('1.2 80 CV (K12/K13)', 'CR12DE', '1240', '80', 'manual', '5', 'gasolina', 2003, 2016),
          pt('0.9 IG-T 90 CV (K14)', 'H4B', '898', '90', 'manual', '5', 'gasolina', 2017, 2022),
        ]),
      ]),
    ]),
    mod('Patrol / Patrol GR / Terrano / Navara', [
      gen('1984–2022', 1984, 2022, [
        ver('SD33 / RD28 / Y60 / Y61 / Terrano II', [
          pt('2.8 TD 6 cil. 116 CV (Y60)', 'RD28T', '2826', '116', 'manual', '5', 'diesel', 1988, 1997),
          pt('3.0 Di 160 CV (Y61)', 'ZD30DDTi', '2953', '160', 'manual', '5', 'diesel', 2000, 2009),
          pt('2.7 TD 125 CV (Terrano II)', 'TD27Ti', '2664', '125', 'manual', '5', 'diesel', 1996, 2006),
        ]),
      ]),
    ]),
    mod('Qashqai / Juke / X-Trail', [
      gen('J10 / J11 / J12 (2007–2026)', 2007, 2026, [
        ver('Acenta / N-Connecta / Tekna', [
          pt('1.5 dCi 110 CV', 'K9K', '1461', '110', 'manual', '6', 'diesel', 2007, 2020),
          pt('1.6 dCi 130 CV', 'R9M', '1598', '130', 'manual', '6', 'diesel', 2011, 2019),
          pt('1.3 DIG-T 140 CV', 'HR13DDT', '1332', '140', 'manual', '6', 'gasolina', 2018, 2026),
        ]),
      ]),
    ]),
  ]),

  mk('Opel', [
    mod('Astra', [
      gen('F / G (1991–2004)', 1991, 2004, [
        ver('GL / GSi / Sport / Coupé Bertone', [
          pt('2.0 GSi 16V 150 CV', 'C20XE', '1998', '150', 'manual', '5', 'gasolina', 1991, 1996),
          pt('2.0 DTI 100 CV', 'Y20DTH', '1995', '100', 'manual', '5', 'diesel', 1998, 2004),
          pt('2.0 Turbo 190 CV Bertone', 'Z20LET', '1998', '190', 'manual', '5', 'gasolina', 2000, 2004),
        ]),
      ]),
      gen('H / J / K / L (2004–2026)', 2004, 2026, [
        ver('Enjoy / GTC / Cosmo / OPC / GS', [
          pt('1.7 CDTi 110 CV', 'Z17DTJ', '1686', '110', 'manual', '6', 'diesel', 2007, 2014),
          pt('1.9 CDTi 150 CV', 'Z19DTH', '1910', '150', 'manual', '6', 'diesel', 2004, 2010),
          pt('1.6 CDTi 136 CV', 'B16DTH', '1598', '136', 'manual', '6', 'diesel', 2014, 2020),
          pt('1.2 Turbo 130 CV', 'F12SHT', '1199', '130', 'manual', '6', 'gasolina', 2019, 2026),
        ]),
      ]),
    ]),
    mod('Calibra / Manta / Kadett', [
      gen('1975–1997', 1975, 1997, [
        ver('GSi / 16V / Turbo 4x4 / GT/E', [
          pt('2.0 GSi 8V 130 CV (Kadett E)', '20SEH', '1998', '130', 'manual', '5', 'gasolina', 1986, 1991),
          pt('2.0 16V 150 CV', 'C20XE', '1998', '150', 'manual', '5', 'gasolina', 1988, 1996),
          pt('2.0 16V Turbo 4x4 204 CV (Calibra)', 'C20LET', '1998', '204', 'manual', '6', 'gasolina', 1992, 1997),
        ]),
      ]),
    ]),
    mod('Corsa', [
      gen('A / B / C (1982–2006)', 1982, 2006, [
        ver('TR / GSi / Swing / Enjoy', [
          pt('1.6 GSi 100 CV (Corsa A)', 'E16SE', '1598', '100', 'manual', '5', 'gasolina', 1988, 1993),
          pt('1.2 16V 75 CV', 'Z12XE', '1199', '75', 'manual', '5', 'gasolina', 2000, 2006),
          pt('1.3 CDTi 70 CV', 'Z13DT', '1248', '70', 'manual', '5', 'diesel', 2003, 2006),
        ]),
      ]),
      gen('D / E / F (2006–2026)', 2006, 2026, [
        ver('Selective / GS Line / OPC', [
          pt('1.4 90 CV', 'Z14XEP', '1364', '90', 'manual', '5', 'gasolina', 2006, 2019),
          pt('1.3 CDTi 95 CV', 'A13DTE', '1248', '95', 'manual', '5', 'diesel', 2010, 2019),
          pt('1.2 Turbo 100 CV (Corsa F)', 'EB2ADTD', '1199', '100', 'manual', '6', 'gasolina', 2019, 2026),
        ]),
      ]),
    ]),
    mod('Vectra / Insignia / Zafira / Mokka / Frontera', [
      gen('1991–2026', 1991, 2026, [
        ver('CDTi / Turbo', [
          pt('1.9 CDTi 150 CV', 'Z19DTH', '1910', '150', 'manual', '6', 'diesel', 2004, 2011),
          pt('2.0 CDTi 160 CV (Insignia)', 'A20DTH', '1956', '160', 'manual', '6', 'diesel', 2008, 2017),
          pt('1.2 Turbo 130 CV (Mokka)', 'EB2ADTS', '1199', '130', 'manual', '6', 'gasolina', 2021, 2026),
        ]),
      ]),
    ]),
  ]),

  mk('Peugeot', [
    mod('106', [
      gen('S1 / S2 (1991–2003)', 1991, 2003, [
        ver('XN / Sport / Rallye / GTi 16V', [
          pt('1.1 60 CV', 'TU1M', '1124', '60', 'manual', '5', 'gasolina', 1991, 2003),
          pt('1.3 Rallye 100 CV', 'TU2J2', '1294', '100', 'manual', '5', 'gasolina', 1993, 1996),
          pt('1.6 Rallye 103 CV', 'TU5J2', '1587', '103', 'manual', '5', 'gasolina', 1996, 1999),
          pt('1.6 16V GTi 120 CV', 'TU5J4', '1587', '120', 'manual', '5', 'gasolina', 1996, 2003),
        ]),
      ]),
    ]),
    mod('205', [
      gen('1983–1998', 1983, 1998, [
        ver('Mito / Generation / GTX / Rallye / GTI', [
          pt('1.8 D 60 CV', 'XUD7', '1769', '60', 'manual', '5', 'diesel', 1984, 1998),
          pt('1.6 GTX 94 CV (Talbot)', 'J2', '1592', '94', 'manual', '5', 'gasolina', 1985, 1990),
          pt('1.3 Rallye 103 CV', 'TU24', '1294', '103', 'manual', '5', 'gasolina', 1988, 1992),
          pt('1.9 GTI 130 CV', 'XU9JA', '1905', '130', 'manual', '5', 'gasolina', 1986, 1994),
        ]),
      ]),
    ]),
    mod('206 / 207 / 208', [
      gen('206 (1998–2012)', 1998, 2012, [
        ver('XR / XS / GTI / RC / CC', [
          pt('1.4 HDi 70 CV', 'DV4TD', '1398', '70', 'manual', '5', 'diesel', 2001, 2012),
          pt('2.0 HDi 90 CV', 'DW10TD', '1997', '90', 'manual', '5', 'diesel', 1999, 2006),
          pt('2.0 16V GTI 136 CV', 'EW10J4', '1997', '136', 'manual', '5', 'gasolina', 1999, 2006),
          pt('2.0 16V RC 177 CV', 'EW10J4S', '1997', '177', 'manual', '5', 'gasolina', 2003, 2006),
        ]),
      ]),
      gen('207 / 208 (2006–2026)', 2006, 2026, [
        ver('Active / Allure / GT / GTi', [
          pt('1.6 HDi 92 / 110 CV', 'DV6TED4', '1560', '92', 'manual', '5', 'diesel', 2006, 2016),
          pt('1.2 PureTech 100 CV', 'EB2ADTD', '1199', '100', 'manual', '6', 'gasolina', 2019, 2026),
          pt('1.6 THP GTi 208 CV', 'EP6FDTX', '1598', '208', 'manual', '6', 'gasolina', 2015, 2018),
        ]),
      ]),
    ]),
    mod('306 / 307 / 308 / 309', [
      gen('306 / 309 (1985–2002)', 1985, 2002, [
        ver('XR / XS / GTI-6', [
          pt('1.9 TD 90 CV', 'XUD9TE', '1905', '90', 'manual', '5', 'diesel', 1993, 2000),
          pt('2.0 HDi 90 CV', 'DW10TD', '1997', '90', 'manual', '5', 'diesel', 1999, 2002),
          pt('2.0 16V GTI-6 167 CV', 'XU10J4RS', '1998', '167', 'manual', '6', 'gasolina', 1996, 2001),
        ]),
      ]),
      gen('307 / 308 (2001–2026)', 2001, 2026, [
        ver('Active / Allure / GT Line / GTi', [
          pt('1.6 HDi 110 / 120 CV', 'DV6FC', '1560', '120', 'manual', '6', 'diesel', 2005, 2018),
          pt('1.5 BlueHDi 130 CV', 'DV5RC', '1499', '130', 'manual', '6', 'diesel', 2018, 2026),
          pt('1.2 PureTech 130 CV', 'EB2DTS', '1199', '130', 'manual', '6', 'gasolina', 2014, 2026),
        ]),
      ]),
    ]),
    mod('405 / 406 / 407 / 508', [
      gen('1987–2025', 1987, 2025, [
        ver('Mi16 / Coupé Pininfarina / HDi / GT', [
          pt('1.9 Mi16 160 CV (405)', 'XU9J4', '1905', '160', 'manual', '5', 'gasolina', 1988, 1993),
          pt('2.0 HDi 110 CV (406)', 'DW10ATED', '1997', '110', 'manual', '5', 'diesel', 1998, 2004),
          pt('3.0 V6 210 CV (406 Coupé)', 'ES9J4S', '2946', '210', 'manual', '5', 'gasolina', 1997, 2004),
          pt('2.0 BlueHDi 163 CV Auto (508)', 'DW10FC', '1997', '163', 'automatic', '8', 'diesel', 2018, 2024),
        ]),
      ]),
    ]),
    mod('2008 / 3008 / 5008 / Partner / Rifter', [
      gen('2008–2026', 2008, 2026, [
        ver('Active / Allure / GT', [
          pt('1.6 HDi 100 / 120 CV', 'DV6FC', '1560', '120', 'manual', '6', 'diesel', 2013, 2019),
          pt('1.5 BlueHDi 130 CV EAT8', 'DV5RC', '1499', '130', 'automatic', '8', 'diesel', 2018, 2026),
          pt('1.2 PureTech 130 CV', 'EB2ADTS', '1199', '130', 'manual', '6', 'gasolina', 2017, 2026),
        ]),
      ]),
    ]),
  ]),

  mk('Pontiac', [
    mod('Firebird', [
      gen('3ª Generación (1982–1992)', 1982, 1992, [
        ver('Base / Formula / Trans Am', [
          pt('2.8 / 3.1 V6 140 CV Auto', 'LH0', '3135', '140', 'automatic', '4', 'gasolina', 1985, 1992),
          pt('5.0 V8 TPI 215 CV', 'LB9', '5001', '215', 'automatic', '4', 'gasolina', 1985, 1992),
        ]),
      ]),
      gen('4ª Generación (1993–2002)', 1993, 2002, [
        ver('Base V6 / Formula / Trans Am', [
          pt('3.4 V6 160 CV Auto', 'L32', '3350', '160', 'automatic', '4', 'gasolina', 1993, 1995),
          pt('3.8 V6 200 CV Auto', 'L36', '3791', '200', 'automatic', '4', 'gasolina', 1995, 2002),
          pt('5.7 V8 LT1 275 CV', 'LT1', '5733', '275', 'automatic', '4', 'gasolina', 1993, 1997),
          pt('5.7 V8 LS1 305 CV', 'LS1', '5665', '305', 'manual', '6', 'gasolina', 1998, 2002),
        ]),
      ]),
    ]),
    mod('Fiero / GTO / Solstice', [
      gen('1984–2009', 1984, 2009, [
        ver('GT / Coupé / Roadster', [
          pt('2.8 V6 140 CV (Fiero GT)', 'L44', '2837', '140', 'manual', '5', 'gasolina', 1985, 1988),
          pt('2.0 Turbo 264 CV (Solstice GXP)', 'LNF', '1998', '264', 'manual', '5', 'gasolina', 2007, 2009),
        ]),
      ]),
    ]),
  ]),

  mk('Porsche', [
    mod('911', [
      gen('930 / 964 / 993 (1974–1998)', 1974, 1998, [
        ver('Carrera / Targa / Turbo', [
          pt('3.2 Carrera 231 CV', '930/20', '3164', '231', 'manual', '5', 'gasolina', 1984, 1989),
          pt('3.6 Carrera 2/4 250 CV (964)', 'M64/01', '3600', '250', 'manual', '5', 'gasolina', 1989, 1994),
          pt('3.6 Carrera 272 / 285 CV (993)', 'M64/05', '3600', '272', 'manual', '6', 'gasolina', 1994, 1998),
        ]),
      ]),
      gen('996 / 997 / 991 / 992 (1998–2026)', 1998, 2026, [
        ver('Carrera / Carrera S / Turbo / GT3', [
          pt('3.4 Carrera 300 CV (996)', 'M96/01', '3387', '300', 'manual', '6', 'gasolina', 1998, 2001),
          pt('3.6 Carrera 325 CV (997)', 'M96/05', '3596', '325', 'manual', '6', 'gasolina', 2004, 2008),
          pt('3.8 Carrera S 385 CV PDK (997.2)', 'MA1/01', '3800', '385', 'semi_auto', '7', 'gasolina', 2008, 2012),
          pt('3.0 Bi-Turbo 450 CV PDK (992)', '9A2Evo', '2981', '450', 'semi_auto', '8', 'gasolina', 2019, 2026),
        ]),
      ]),
    ]),
    mod('924 / 944 / 928', [
      gen('Transaxle (1976–1995)', 1976, 1995, [
        ver('Base / S2 / Turbo', [
          pt('2.0 125 CV (924)', 'XK', '1984', '125', 'manual', '5', 'gasolina', 1976, 1985),
          pt('2.5 163 CV (944)', 'M44/01', '2479', '163', 'manual', '5', 'gasolina', 1982, 1989),
          pt('3.0 16V 211 CV (944 S2)', 'M44/41', '2990', '211', 'manual', '5', 'gasolina', 1989, 1991),
        ]),
      ]),
    ]),
    mod('Boxster / Cayman', [
      gen('986 / 987 / 981 / 718 (1996–2025)', 1996, 2025, [
        ver('Base / S / GTS', [
          pt('2.7 220 / 245 CV', 'M96/22', '2687', '228', 'manual', '5', 'gasolina', 1999, 2008),
          pt('3.2 / 3.4 S 260 / 295 CV', 'M97/21', '3387', '295', 'manual', '6', 'gasolina', 2004, 2012),
          pt('2.0 Turbo 300 CV PDK (718)', 'MA2.20', '1988', '300', 'semi_auto', '7', 'gasolina', 2016, 2025),
        ]),
      ]),
    ]),
    mod('Cayenne / Macan / Panamera', [
      gen('2003–2026', 2003, 2026, [
        ver('Diesel / S / GTS / Turbo / E-Hybrid', [
          pt('3.0 V6 Diesel 245 / 262 CV', 'MCR.CA', '2967', '245', 'automatic', '8', 'diesel', 2010, 2018),
          pt('4.8 V8 S 400 CV', 'M48.02', '4806', '400', 'automatic', '8', 'gasolina', 2010, 2015),
          pt('3.0 V6 S 354 CV PDK (Macan)', 'DLZB', '2995', '354', 'semi_auto', '7', 'gasolina', 2018, 2024),
        ]),
      ]),
    ]),
  ]),

  mk('Renault', [
    mod('Alpine A110', [
      gen('Clásico (1962–1977)', 1962, 1977, [
        ver('1300 / 1600S (FASA España)', [
          pt('1.3 70 CV FASA', '810', '1289', '70', 'manual', '4', 'gasolina', 1970, 1977),
        ]),
      ]),
      gen('Moderno (2017–2026)', 2017, 2026, [
        ver('Pure / Légende / S / R', [
          pt('1.8 TCe 252 CV EDC', 'M5P', '1798', '252', 'semi_auto', '7', 'gasolina', 2017, 2026),
          pt('1.8 TCe 300 CV S', 'M5P', '1798', '300', 'semi_auto', '7', 'gasolina', 2021, 2026),
        ]),
      ]),
    ]),
    mod('Captur / Kadjar / Arkana / Austral', [
      gen('2013–2026', 2013, 2026, [
        ver('Life / Zen / Intens / Techno / Esprit Alpine', [
          pt('0.9 TCe 90 CV', 'H4B', '898', '90', 'manual', '5', 'gasolina', 2013, 2019),
          pt('1.5 dCi 90 / 115 CV', 'K9K', '1461', '115', 'manual', '6', 'diesel', 2013, 2021),
          pt('1.3 TCe 140 CV', 'H5H', '1332', '140', 'manual', '6', 'gasolina', 2019, 2026),
          pt('1.6 E-Tech Hybrid 145 CV', 'H4M', '1598', '145', 'automatic', '6', 'hibrido', 2021, 2026),
        ]),
      ]),
    ]),
    mod('Clio', [
      gen('Clio I (1990–1998)', 1990, 1998, [
        ver('RL / RN / RT / 16V / Williams', [
          pt('1.2 60 CV Energy', 'E7F', '1171', '60', 'manual', '5', 'gasolina', 1990, 1998),
          pt('1.9 D 65 CV', 'F8Q', '1870', '65', 'manual', '5', 'diesel', 1991, 1998),
          pt('1.8 16V 137 CV', 'F7P', '1764', '137', 'manual', '5', 'gasolina', 1991, 1996),
          pt('2.0 16V Williams 150 CV', 'F7R', '1998', '150', 'manual', '5', 'gasolina', 1993, 1996),
        ]),
      ]),
      gen('Clio II (1998–2012)', 1998, 2012, [
        ver('Authentique / Dynamique / Sport', [
          pt('1.2 16V 75 CV', 'D4F', '1149', '75', 'manual', '5', 'gasolina', 2001, 2012),
          pt('1.5 dCi 65 / 80 CV', 'K9K', '1461', '80', 'manual', '5', 'diesel', 2001, 2010),
          pt('2.0 16V Sport 172 / 182 CV', 'F4R', '1998', '182', 'manual', '5', 'gasolina', 2000, 2005),
        ]),
      ]),
      gen('Clio III (2005–2014)', 2005, 2014, [
        ver('Expression / Dynamique / RS', [
          pt('1.5 dCi 85 / 105 CV', 'K9K', '1461', '85', 'manual', '5', 'diesel', 2005, 2012),
          pt('1.2 TCe 100 CV', 'D4FT', '1149', '100', 'manual', '5', 'gasolina', 2007, 2012),
          pt('2.0 16V RS 197 / 203 CV', 'F4R', '1998', '203', 'manual', '6', 'gasolina', 2006, 2012),
        ]),
      ]),
      gen('Clio IV / V (2012–2026)', 2012, 2026, [
        ver('Intens / Zen / RS Line / RS / E-Tech', [
          pt('0.9 TCe 90 CV', 'H4B', '898', '90', 'manual', '5', 'gasolina', 2012, 2019),
          pt('1.5 dCi 90 CV', 'K9K', '1461', '90', 'manual', '5', 'diesel', 2012, 2022),
          pt('1.0 TCe 90 / 100 CV GLP', 'H4D', '999', '100', 'manual', '6', 'glp', 2019, 2026),
          pt('1.6 TCe RS 200 / Trophy 220 CV', 'M5M', '1618', '200', 'semi_auto', '6', 'gasolina', 2013, 2018),
        ]),
      ]),
    ]),
    mod('Kangoo / Trafic / Express', [
      gen('1985–2026', 1985, 2026, [
        ver('Combi / Furgón', [
          pt('1.9 D 65 CV', 'F8Q', '1870', '65', 'manual', '5', 'diesel', 1995, 2004),
          pt('1.5 dCi 75 / 95 / 115 CV', 'K9K', '1461', '95', 'manual', '6', 'diesel', 2003, 2026),
          pt('2.0 dCi 115 / 150 CV (Trafic)', 'M9R', '1995', '150', 'manual', '6', 'diesel', 2006, 2026),
        ]),
      ]),
    ]),
    mod('Laguna / Talisman', [
      gen('I / II / III (1994–2022)', 1994, 2022, [
        ver('Expression / Dynamique / Initiale / Coupé', [
          pt('1.9 dCi 120 CV', 'F9Q', '1870', '120', 'manual', '6', 'diesel', 2001, 2007),
          pt('2.0 dCi 150 / 175 CV', 'M9R', '1995', '150', 'manual', '6', 'diesel', 2007, 2016),
          pt('1.6 dCi 130 / 160 CV', 'R9M', '1598', '160', 'semi_auto', '6', 'diesel', 2015, 2021),
        ]),
      ]),
    ]),
    mod('Mégane', [
      gen('Mégane I / II (1995–2009)', 1995, 2009, [
        ver('Coupé / Berlina / Cabrio / RS', [
          pt('1.6 16V 110 CV', 'K4M', '1598', '110', 'manual', '5', 'gasolina', 1999, 2009),
          pt('1.5 dCi 105 CV', 'K9K', '1461', '105', 'manual', '6', 'diesel', 2003, 2009),
          pt('1.9 dCi 120 / 130 CV', 'F9Q', '1870', '120', 'manual', '6', 'diesel', 2002, 2009),
          pt('2.0 Turbo RS 225 CV', 'F4Rt', '1998', '225', 'manual', '6', 'gasolina', 2004, 2009),
        ]),
      ]),
      gen('Mégane III / IV (2008–2024)', 2008, 2024, [
        ver('Dynamique / GT Line / Zen / RS', [
          pt('1.5 dCi 110 / 115 CV', 'K9K', '1461', '110', 'manual', '6', 'diesel', 2009, 2023),
          pt('1.3 TCe 140 CV', 'H5H', '1332', '140', 'manual', '6', 'gasolina', 2018, 2024),
          pt('2.0 Turbo RS 250 / 265 CV (III)', 'F4Rt', '1998', '265', 'manual', '6', 'gasolina', 2010, 2016),
          pt('1.8 TCe RS 280 / Trophy 300 CV (IV)', 'M5P', '1798', '300', 'manual', '6', 'gasolina', 2018, 2023),
        ]),
      ]),
    ]),
    mod('R4 / R6 / R8 / R12', [
      gen('Clásicos FASA (1961–1993)', 1961, 1993, [
        ver('TL / GTL / TS / Clan', [
          pt('852 cc 34 CV (R4 TL)', '800', '852', '34', 'manual', '4', 'gasolina', 1968, 1982),
          pt('1.1 34 CV (R4 GTL / Clan)', '688', '1108', '34', 'manual', '4', 'gasolina', 1978, 1993),
          pt('1.3 TS 66 CV (R12)', '810', '1289', '66', 'manual', '4', 'gasolina', 1972, 1982),
        ]),
      ]),
    ]),
    mod('R5 / Supercinco', [
      gen('R5 (1972–1984)', 1972, 1984, [
        ver('TL / GTL / TS / TX / Copa Turbo', [
          pt('1.1 GTL 45 CV', '688', '1108', '45', 'manual', '4', 'gasolina', 1975, 1984),
          pt('1.4 TX 63 CV', '847', '1397', '63', 'manual', '5', 'gasolina', 1981, 1984),
          pt('1.4 Copa Turbo 110 CV', 'C6J', '1397', '110', 'manual', '5', 'gasolina', 1982, 1984),
        ]),
      ]),
      gen('Supercinco (1984–1996)', 1984, 1996, [
        ver('GTL / GTX / Baccara / GT Turbo', [
          pt('1.4 GTL / GTS 60–72 CV', 'C2J', '1397', '68', 'manual', '5', 'gasolina', 1984, 1991),
          pt('1.7 GTX / Baccara 90 CV', 'F2N', '1721', '90', 'manual', '5', 'gasolina', 1987, 1991),
          pt('1.4 GT Turbo 115 / 120 CV', 'C1J', '1397', '120', 'manual', '5', 'gasolina', 1985, 1991),
        ]),
      ]),
    ]),
    mod('R9 / R11 / R19 / R21', [
      gen('1981–1996', 1981, 1996, [
        ver('GTS / TXE / 16V / Turbo', [
          pt('1.4 Turbo 105 / 115 CV (R11)', 'C1J', '1397', '115', 'manual', '5', 'gasolina', 1984, 1988),
          pt('1.8 16V 137 CV (R19)', 'F7P', '1764', '137', 'manual', '5', 'gasolina', 1990, 1995),
          pt('2.0 Turbo 175 CV (R21)', 'J7R', '1995', '175', 'manual', '5', 'gasolina', 1987, 1993),
        ]),
      ]),
    ]),
    mod('Scénic / Grand Scénic / Espace', [
      gen('1996–2024', 1996, 2024, [
        ver('Dynamique / Zen / Initiale', [
          pt('1.5 dCi 110 CV', 'K9K', '1461', '110', 'manual', '6', 'diesel', 2005, 2019),
          pt('1.6 dCi 130 CV', 'R9M', '1598', '130', 'manual', '6', 'diesel', 2011, 2018),
        ]),
      ]),
    ]),
    mod('Twingo', [
      gen('I / II / III (1993–2024)', 1993, 2024, [
        ver('Base / Initiale / RS', [
          pt('1.2 58 / 75 CV', 'D7F', '1149', '58', 'manual', '5', 'gasolina', 1993, 2014),
          pt('1.6 16V RS 133 CV', 'K4M', '1598', '133', 'manual', '5', 'gasolina', 2008, 2013),
          pt('0.9 TCe 90 CV', 'H4B', '898', '90', 'manual', '5', 'gasolina', 2014, 2020),
        ]),
      ]),
    ]),
  ]),

  mk('Saab', [
    mod('900 / 9000 / 9-3 / 9-5', [
      gen('1978–2011', 1978, 2011, [
        ver('Turbo / Aero / TiD', [
          pt('2.0 Turbo 16V 175 CV (900 Classic)', 'B202L', '1985', '175', 'manual', '5', 'gasolina', 1984, 1993),
          pt('2.0t 175 / 210 CV Aero (9-3)', 'B207R', '1998', '210', 'manual', '6', 'gasolina', 2002, 2011),
          pt('1.9 TiD 150 CV (9-3)', 'Z19DTH', '1910', '150', 'manual', '6', 'diesel', 2004, 2011),
        ]),
      ]),
    ]),
  ]),

  mk('SEAT', [
    mod('600 / 850 / 127 / Panda / Marbella', [
      gen('Clásicos populares (1957–1998)', 1957, 1998, [
        ver('N / D / E / L Especial / CL', [
          pt('767 cc 29 CV (600 E/L)', 'DA', '767', '29', 'manual', '4', 'gasolina', 1963, 1973),
          pt('903 cc 47 CV (127)', 'HB', '903', '47', 'manual', '4', 'gasolina', 1972, 1982),
          pt('903 cc 40 CV (Panda / Marbella)', '100GL', '903', '40', 'manual', '5', 'gasolina', 1980, 1998),
        ]),
      ]),
    ]),
    mod('124 / 1430 / 131 / 132', [
      gen('Tracción trasera (1968–1984)', 1968, 1984, [
        ver('D / Especial / Supermirafiori / FL', [
          pt('1.4 75 CV (1430 / 124D)', 'FD', '1438', '75', 'manual', '4', 'gasolina', 1969, 1980),
          pt('1.6 Biárbol 95 CV (124 / 131)', 'GA', '1592', '95', 'manual', '5', 'gasolina', 1975, 1984),
          pt('2.0 Biárbol 114 CV (FL90 / 131 Diplomatic)', 'GE', '1919', '114', 'manual', '5', 'gasolina', 1979, 1984),
        ]),
      ]),
    ]),
    mod('Arona / Ateca / Tarraco', [
      gen('2016–2026', 2016, 2026, [
        ver('Reference / Style / Xcellence / FR', [
          pt('1.0 TSI 110 / 115 CV', 'DKRF', '999', '115', 'manual', '6', 'gasolina', 2017, 2026),
          pt('1.5 TSI 150 CV DSG', 'DADA', '1498', '150', 'semi_auto', '7', 'gasolina', 2018, 2026),
          pt('2.0 TDI 150 CV', 'DFFA', '1968', '150', 'manual', '6', 'diesel', 2016, 2026),
        ]),
      ]),
    ]),
    mod('Ibiza', [
      gen('021A / 6K (1984–2002)', 1984, 2002, [
        ver('System Porsche / GLX / GTi / Cupra', [
          pt('1.5 System Porsche 90 CV', '021A', '1461', '90', 'manual', '5', 'gasolina', 1984, 1993),
          pt('1.9 TDI 90 / 110 CV (6K)', 'AFN', '1896', '110', 'manual', '5', 'diesel', 1996, 2002),
          pt('1.8T 20V Cupra 156 CV', 'AQX', '1781', '156', 'manual', '5', 'gasolina', 2000, 2002),
        ]),
      ]),
      gen('6L (2002–2008)', 2002, 2008, [
        ver('Stella / Sport / FR / Cupra', [
          pt('1.9 TDI 100 CV', 'AXR', '1896', '100', 'manual', '5', 'diesel', 2002, 2008),
          pt('1.9 TDI 130 CV FR', 'ASZ', '1896', '130', 'manual', '6', 'diesel', 2002, 2008),
          pt('1.8T 20V FR 150 CV', 'BJX', '1781', '150', 'manual', '5', 'gasolina', 2004, 2008),
          pt('1.9 TDI 160 CV Cupra', 'BPX', '1896', '160', 'manual', '6', 'diesel', 2004, 2008),
        ]),
      ]),
      gen('6J / 6F (2008–2026)', 2008, 2026, [
        ver('Reference / Style / FR / Cupra', [
          pt('1.6 TDI 105 CV', 'CAYC', '1598', '105', 'manual', '5', 'diesel', 2009, 2015),
          pt('1.0 TSI 95 / 115 CV', 'CHZL', '999', '115', 'manual', '6', 'gasolina', 2017, 2026),
          pt('1.5 TSI 150 CV FR DSG', 'DADA', '1498', '150', 'semi_auto', '7', 'gasolina', 2018, 2026),
        ]),
      ]),
    ]),
    mod('León', [
      gen('1M (1999–2005)', 1999, 2005, [
        ver('Signo / Sport / FR / Cupra R', [
          pt('1.9 TDI 110 CV', 'ASV', '1896', '110', 'manual', '5', 'diesel', 1999, 2005),
          pt('1.9 TDI 150 CV FR', 'ARL', '1896', '150', 'manual', '6', 'diesel', 2001, 2005),
          pt('1.8T 20V 180 CV', 'AUQ', '1781', '180', 'manual', '6', 'gasolina', 2000, 2005),
          pt('1.8T Cupra R 225 CV', 'BAM', '1781', '225', 'manual', '6', 'gasolina', 2003, 2005),
        ]),
      ]),
      gen('1P / 5F / KL (2005–2026)', 2005, 2026, [
        ver('Reference / Style / FR / Cupra', [
          pt('1.9 TDI 105 CV (1P)', 'BXE', '1896', '105', 'manual', '5', 'diesel', 2005, 2010),
          pt('2.0 TDI 150 CV (5F/KL)', 'CRMB', '1968', '150', 'manual', '6', 'diesel', 2012, 2026),
          pt('1.5 TSI 130 / 150 CV', 'DADA', '1498', '150', 'manual', '6', 'gasolina', 2018, 2026),
          pt('2.0 TSI Cupra 280 / 300 CV', 'CJXC', '1984', '300', 'semi_auto', '6', 'gasolina', 2014, 2020),
        ]),
      ]),
    ]),
    mod('Toledo / Córdoba / Altea / Exeo', [
      gen('1991–2019', 1991, 2019, [
        ver('GLX / Signo / Style / Sport', [
          pt('1.9 TDI 110 CV', 'AFN', '1896', '110', 'manual', '5', 'diesel', 1996, 2004),
          pt('2.0 TDI 143 CV (Exeo)', 'CAGA', '1968', '143', 'manual', '6', 'diesel', 2009, 2013),
        ]),
      ]),
    ]),
  ]),

  mk('Simca / Talbot', [
    mod('Simca 1000 / 1200 / Talbot Horizon / Samba', [
      gen('1966–1987', 1966, 1987, [
        ver('GL / GLS / TI / Rallye', [
          pt('944 cc 40 CV (Simca 1000)', '349', '944', '40', 'manual', '4', 'gasolina', 1966, 1977),
          pt('1.3 82 CV (Simca 1000 Rallye)', 'G1', '1294', '82', 'manual', '4', 'gasolina', 1972, 1977),
          pt('1.4 83 CV (Simca 1200 TI / Horizon)', 'Y2', '1442', '83', 'manual', '4', 'gasolina', 1976, 1986),
        ]),
      ]),
    ]),
  ]),

  mk('Skoda', [
    mod('Fabia / Scala / Kamiq', [
      gen('2000–2026', 2000, 2026, [
        ver('Ambition / Style / Monte Carlo / RS', [
          pt('1.9 TDI 100 / 130 CV RS', 'ASZ', '1896', '130', 'manual', '6', 'diesel', 2003, 2007),
          pt('1.0 TSI 95 / 110 CV', 'DKLA', '999', '110', 'manual', '6', 'gasolina', 2017, 2026),
        ]),
      ]),
    ]),
    mod('Octavia / Superb / Karoq / Kodiaq', [
      gen('1997–2026', 1997, 2026, [
        ver('Ambition / Style / L&K / RS', [
          pt('1.9 TDI 105 CV', 'BKC', '1896', '105', 'manual', '5', 'diesel', 2004, 2010),
          pt('2.0 TDI 150 CV DSG', 'CRMB', '1968', '150', 'semi_auto', '7', 'diesel', 2013, 2026),
          pt('2.0 TSI RS 245 CV DSG', 'DLBA', '1984', '245', 'semi_auto', '7', 'gasolina', 2017, 2026),
        ]),
      ]),
    ]),
  ]),

  mk('Smart', [
    mod('Fortwo / Forfour / Roadster', [
      gen('450 / 451 / 453 (1998–2024)', 1998, 2024, [
        ver('Pure / Passion / Brabus / EQ', [
          pt('0.7 Turbo 61 / 82 CV (450/Roadster)', 'M160', '698', '82', 'semi_auto', '6', 'gasolina', 2003, 2007),
          pt('1.0 71 CV MHD (451)', '3B21', '999', '71', 'semi_auto', '5', 'gasolina', 2007, 2014),
          pt('0.9 Turbo 90 CV (453)', 'H4B', '898', '90', 'semi_auto', '6', 'gasolina', 2015, 2019),
        ]),
      ]),
    ]),
  ]),

  mk('Subaru', [
    mod('BRZ / Forester / Legacy / Outback / XV', [
      gen('1997–2026', 1997, 2026, [
        ver('Boxer AWD / RWD', [
          pt('2.0 Boxer 150 CV AWD', 'FB20', '1995', '150', 'cvt', '6', 'gasolina', 2012, 2024),
          pt('2.0 Boxer 200 CV (BRZ)', 'FA20', '1998', '200', 'manual', '6', 'gasolina', 2012, 2020),
        ]),
      ]),
    ]),
    mod('Impreza / WRX STI', [
      gen('GC8 (1992–2000)', 1992, 2000, [
        ver('GT Turbo / WRX / STI', [
          pt('2.0 Turbo 211 / 218 CV AWD', 'EJ205', '1994', '218', 'manual', '5', 'gasolina', 1994, 2000),
        ]),
      ]),
      gen('GD / GR / VA (2001–2020)', 2001, 2020, [
        ver('WRX / WRX STI', [
          pt('2.0 Turbo 225 CV WRX', 'EJ205', '1994', '225', 'manual', '5', 'gasolina', 2001, 2005),
          pt('2.5 Turbo 300 CV STI', 'EJ257', '2457', '300', 'manual', '6', 'gasolina', 2006, 2019),
        ]),
      ]),
    ]),
  ]),

  mk('Suzuki', [
    mod('Samurai / Santana / Jimny', [
      gen('1984–2026', 1984, 2026, [
        ver('SJ410 / SJ413 / Jimny', [
          pt('1.3 64 / 70 CV (Samurai)', 'G13BA', '1298', '70', 'manual', '5', 'gasolina', 1988, 2003),
          pt('1.3 16V 85 CV (Jimny)', 'M13A', '1328', '85', 'manual', '5', 'gasolina', 2001, 2018),
          pt('1.5 102 CV (Jimny IV)', 'K15B', '1462', '102', 'manual', '5', 'gasolina', 2018, 2026),
        ]),
      ]),
    ]),
    mod('Swift / Vitara / Ignis', [
      gen('1989–2026', 1989, 2026, [
        ver('GTi / Sport / GLX / AllGrip', [
          pt('1.3 16V GTi 101 CV', 'G13B', '1298', '101', 'manual', '5', 'gasolina', 1989, 1996),
          pt('1.6 136 CV Swift Sport', 'M16A', '1586', '136', 'manual', '6', 'gasolina', 2012, 2017),
          pt('1.4 BoosterJet 129 / 140 CV', 'K14D', '1373', '129', 'manual', '6', 'hibrido', 2018, 2026),
        ]),
      ]),
    ]),
  ]),

  mk('Tesla', [
    mod('Model 3 / Model Y / Model S / Model X', [
      gen('2014–2026', 2014, 2026, [
        ver('RWD / Long Range / Performance', [
          pt('Eléctrico RWD 283 CV', '3D7', '0', '283', 'automatic', '1', 'electrico', 2019, 2026),
          pt('Eléctrico Dual Motor Long Range 498 CV', '3D3/3D5', '0', '498', 'automatic', '1', 'electrico', 2019, 2026),
          pt('Eléctrico Performance 534 CV', '3D1/3D6', '0', '534', 'automatic', '1', 'electrico', 2019, 2026),
        ]),
      ]),
    ]),
  ]),

  mk('Toyota', [
    mod('Celica / MR2 / GT86 / Supra', [
      gen('1986–2026', 1986, 2026, [
        ver('STi / GT / TSport / MK4 / GR', [
          pt('2.0 16V 156 / 175 CV (Celica ST182/ST202)', '3S-GE', '1998', '175', 'manual', '5', 'gasolina', 1990, 1999),
          pt('1.8 VVTL-i 192 CV (Celica T23)', '2ZZ-GE', '1796', '192', 'manual', '6', 'gasolina', 2000, 2006),
          pt('2.0 Boxer 200 CV (GT86)', '4U-GSE', '1998', '200', 'manual', '6', 'gasolina', 2012, 2020),
          pt('3.0 Twin Turbo 330 CV (Supra MK4)', '2JZ-GTE', '2997', '330', 'manual', '6', 'gasolina', 1993, 2002),
          pt('3.0 Turbo 340 CV (GR Supra)', 'B58', '2998', '340', 'automatic', '8', 'gasolina', 2019, 2026),
        ]),
      ]),
    ]),
    mod('Corolla / Auris / Yaris / Prius', [
      gen('1998–2026', 1998, 2026, [
        ver('Active / Style / GR Sport / GR Yaris', [
          pt('1.5 Hybrid 116 CV (Yaris)', 'M15A-FXE', '1490', '116', 'cvt', '1', 'hibrido', 2020, 2026),
          pt('1.8 Hybrid 122 / 140 CV (Corolla/Auris/Prius)', '2ZR-FXE', '1798', '140', 'cvt', '1', 'hibrido', 2013, 2026),
          pt('2.0 Hybrid 184 / 196 CV (Corolla)', 'M20A-FXS', '1987', '196', 'cvt', '1', 'hibrido', 2019, 2026),
          pt('1.6 Turbo 261 CV GR Yaris 4WD', 'G16E-GTS', '1618', '261', 'manual', '6', 'gasolina', 2020, 2026),
        ]),
      ]),
    ]),
    mod('Land Cruiser / Hilux / RAV4 / C-HR', [
      gen('1985–2026', 1985, 2026, [
        ver('GX / VX / KXR / Advance', [
          pt('3.0 TD 125 CV (KZJ90/95)', '1KZ-TE', '2982', '125', 'manual', '5', 'diesel', 1996, 2002),
          pt('3.0 D-4D 163 / 173 CV (KDJ120/150)', '1KD-FTV', '2982', '173', 'manual', '6', 'diesel', 2003, 2015),
          pt('2.5 Hybrid 218 CV (RAV4)', 'A25A-FXS', '2487', '218', 'cvt', '1', 'hibrido', 2019, 2026),
          pt('1.8 Hybrid 122 CV (C-HR)', '2ZR-FXE', '1798', '122', 'cvt', '1', 'hibrido', 2016, 2024),
        ]),
      ]),
    ]),
  ]),

  mk('Volkswagen', [
    mod('Escarabajo / Beetle', [
      gen('Clásico (1949–2003)', 1949, 2003, [
        ver('1200 / 1300 / 1303', [
          pt('1.2 34 CV Boxer aire', 'D', '1192', '34', 'manual', '4', 'gasolina', 1960, 1985),
          pt('1.6 50 CV Boxer aire', 'AD', '1584', '50', 'manual', '4', 'gasolina', 1970, 1980),
        ]),
      ]),
    ]),
    mod('Golf', [
      gen('Mk1 / Mk2 (1974–1992)', 1974, 1992, [
        ver('CL / GL / GTD / GTI / GTI 16V / G60', [
          pt('1.6 GTD 70 / 80 CV', 'JR', '1588', '70', 'manual', '5', 'diesel', 1982, 1992),
          pt('1.8 GTI 8V 112 CV', 'PB', '1781', '112', 'manual', '5', 'gasolina', 1984, 1991),
          pt('1.8 GTI 16V 139 CV', 'KR', '1781', '139', 'manual', '5', 'gasolina', 1986, 1991),
          pt('1.8 G60 160 CV', 'PG', '1781', '160', 'manual', '5', 'gasolina', 1990, 1991),
        ]),
      ]),
      gen('Mk3 / Mk4 (1991–2003)', 1991, 2003, [
        ver('GTI / VR6 / TDI / R32', [
          pt('1.9 TDI 110 CV', 'AFN', '1896', '110', 'manual', '5', 'diesel', 1996, 2002),
          pt('1.9 TDI 130 CV (Mk4)', 'ASZ', '1896', '130', 'manual', '6', 'diesel', 2001, 2003),
          pt('1.8T GTI 150 / 180 CV (Mk4)', 'AUQ', '1781', '180', 'manual', '6', 'gasolina', 1998, 2003),
          pt('2.8 VR6 174 CV (Mk3)', 'AAA', '2792', '174', 'manual', '5', 'gasolina', 1992, 1997),
        ]),
      ]),
      gen('Mk5 / Mk6 (2003–2012)', 2003, 2012, [
        ver('Advance / Sport / GTI / GTD / R', [
          pt('1.9 TDI 105 CV', 'BKC', '1896', '105', 'manual', '5', 'diesel', 2003, 2009),
          pt('2.0 TDI 140 CV', 'BKD', '1968', '140', 'manual', '6', 'diesel', 2003, 2012),
          pt('2.0 TFSI GTI 200 / 210 CV', 'CCZB', '1984', '210', 'manual', '6', 'gasolina', 2004, 2012),
        ]),
      ]),
      gen('Mk7 / Mk8 (2012–2026)', 2012, 2026, [
        ver('Advance / R-Line / GTI / GTD / R', [
          pt('1.6 TDI 115 CV', 'DDYA', '1598', '115', 'manual', '5', 'diesel', 2016, 2020),
          pt('2.0 TDI 150 CV DSG', 'CRBC', '1968', '150', 'semi_auto', '7', 'diesel', 2012, 2026),
          pt('1.5 TSI 150 CV', 'DADA', '1498', '150', 'manual', '6', 'gasolina', 2017, 2026),
          pt('2.0 TSI GTI 230 / 245 CV DSG', 'CHHA', '1984', '245', 'semi_auto', '7', 'gasolina', 2013, 2026),
          pt('2.0 TSI R 300 / 320 CV 4Motion', 'CJXC', '1984', '320', 'semi_auto', '7', 'gasolina', 2014, 2026),
        ]),
      ]),
    ]),
    mod('Passat / Scirocco / Corrado / Polo', [
      gen('1988–2026', 1988, 2026, [
        ver('Advance / R-Line / GTI / VR6 / G60', [
          pt('1.0 TSI 95 / 110 CV (Polo)', 'CHZL', '999', '95', 'manual', '5', 'gasolina', 2017, 2026),
          pt('2.0 TDI 150 CV (Passat)', 'CRLB', '1968', '150', 'manual', '6', 'diesel', 2014, 2024),
          pt('2.0 TSI 210 CV (Scirocco)', 'CCZB', '1984', '210', 'manual', '6', 'gasolina', 2009, 2017),
          pt('2.9 VR6 190 CV (Corrado)', 'ABV', '2861', '190', 'manual', '5', 'gasolina', 1991, 1995),
        ]),
      ]),
    ]),
    mod('Tiguan / T-Roc / Touareg', [
      gen('2003–2026', 2003, 2026, [
        ver('Advance / R-Line / 4Motion', [
          pt('1.5 TSI 150 CV DSG', 'DADA', '1498', '150', 'semi_auto', '7', 'gasolina', 2018, 2026),
          pt('2.0 TDI 150 CV 4Motion', 'DFGA', '1968', '150', 'semi_auto', '7', 'diesel', 2016, 2026),
          pt('3.0 V6 TDI 245 / 286 CV (Touareg)', 'CRCA', '2967', '245', 'automatic', '8', 'diesel', 2011, 2025),
        ]),
      ]),
    ]),
    mod('Transporter / California / Multivan (T2–T6) / Caddy', [
      gen('1970–2026', 1970, 2026, [
        ver('T3 / T4 / T5 / T6 / Caddy', [
          pt('1.6 TD 70 CV (T3)', 'JX', '1588', '70', 'manual', '5', 'diesel', 1984, 1992),
          pt('2.5 TDI 102 CV (T4)', 'ACV', '2461', '102', 'manual', '5', 'diesel', 1995, 2003),
          pt('2.0 TDI 140 / 150 CV (T5/T6)', 'CXHA', '1968', '150', 'manual', '6', 'diesel', 2010, 2024),
        ]),
      ]),
    ]),
  ]),

  mk('Volvo', [
    mod('240 / 740 / 850 / 940', [
      gen('Clásicos (1974–1998)', 1974, 1998, [
        ver('GL / GLE / T5 / T5-R', [
          pt('2.3 116 / 131 CV Redblock', 'B230F', '2316', '116', 'manual', '5', 'gasolina', 1985, 1996),
          pt('2.3 T5 225 CV 5 cil. (850)', 'B5234T', '2319', '225', 'manual', '5', 'gasolina', 1993, 1997),
        ]),
      ]),
    ]),
    mod('S40 / V40 / C30 / S60 / V60 / V70', [
      gen('2000–2025', 2000, 2025, [
        ver('Momentum / R-Design / Summum', [
          pt('2.0 D2 / D3 120 / 150 CV', 'D4204T', '1969', '150', 'manual', '6', 'diesel', 2012, 2022),
          pt('2.4 D5 185 / 205 CV 5 cil.', 'D5244T', '2400', '185', 'automatic', '6', 'diesel', 2005, 2015),
        ]),
      ]),
    ]),
    mod('XC40 / XC60 / XC90', [
      gen('2003–2026', 2003, 2026, [
        ver('Momentum / Inscription / R-Design', [
          pt('2.0 D4 190 CV Auto', 'D4204T14', '1969', '190', 'automatic', '8', 'diesel', 2015, 2023),
          pt('2.0 B4 Mild-Hybrid 197 CV Auto', 'B420T2', '1969', '197', 'automatic', '8', 'hibrido', 2020, 2026),
        ]),
      ]),
    ]),
  ]),
].sort((a, b) => a.name.localeCompare(b.name, 'es'));
