import type {
  ExternalKnotenarmDto,
  ExternalLaengsverkehrDto,
  ExternalQuerungsverkehrDto,
  ExternalVerkehrsbeziehungDto,
  ExternalZaehlungDto,
  ZeitintervallDto,
} from "@/api/client";
import type { StartUhrzeitEndeUhrzeit } from "@/types/common/StartUhrzeitEndeUhrzeit";

import { isNil, parseInt } from "lodash";

import { Zaehlart } from "@/api/client";
import { useKnotenarmFileStore } from "@/store/KnotenarmFileStore";
import { intervallnummern } from "@/types/enum/Intervallnummern";

const SEPARATOR = ";";

export function useCsvToZeitintervallTransformationUtils() {
  const knotenarmFileStore = useKnotenarmFileStore();

  function transformCsvDataInKnotenarmeToZeitintervalleAndAddToZaehlung(
    zaehlung: ExternalZaehlungDto
  ) {
    const zaehlart = zaehlung.zaehlart;

    if (zaehlart === Zaehlart.Fjs) {
      prepareForSaveZaehlungFjs(zaehlung);
    } else if (zaehlart === Zaehlart.Qu) {
      prepareForSaveZaehlungQu(zaehlung);
    } else if (zaehlart === Zaehlart.Qjs) {
      prepareForSaveZaehlungQjs(zaehlung);
    } else {
      // alle anderen Zählarten
      prepareForSaveZaehlung(zaehlung);
    }
  }

  /**
   * Bereitet die tiefen Kopie auf das Speichern vor.
   * D.h. es werden die CSV-Files in Zeitintervall-Objekte umgewandelt
   * und den Verkehrsbeziehungen zu geordnet. Für alle Zählarten außer FJS, QJS und QU.
   * @param {ExternalZaehlungDto} zaehlung - Die Zählung, die zum Speichern aufbereitet werden soll.
   */
  function prepareForSaveZaehlung(zaehlung: ExternalZaehlungDto) {
    const zeitintervalleProVerkehrsbeziehung: Map<
      string,
      Array<ZeitintervallDto>
    > = new Map<string, Array<ZeitintervallDto>>();
    zaehlung.knotenarme?.forEach((arm: ExternalKnotenarmDto) => {
      const filedata = knotenarmFileStore.getFiledata(arm.nummer);
      if (arm.filename && filedata.length > 0) {
        transformCsvDataToVerkehrsbeziehung(filedata).forEach((value, key) => {
          zeitintervalleProVerkehrsbeziehung.set(key, value);
        });
      }
    });

    zaehlung.verkehrsbeziehungen?.forEach(
      (fz: ExternalVerkehrsbeziehungDto) => {
        const key: string = getKeyOfVerkehrsbeziehung(
          fz,
          zaehlung.kreisverkehr
        );
        if (zeitintervalleProVerkehrsbeziehung.has(key)) {
          fz.zeitintervalle = zeitintervalleProVerkehrsbeziehung.get(key)!;
        }
        fz.isKreuzung = !zaehlung.kreisverkehr;
      }
    );
  }

  /**
   * Diese Funktion bereitet die FJS-Daten für die Speicherung vor.
   * D.h. es werden die CSV-Files in Zeitintervall-Objekte umgewandelt
   * und den Längsverkehren zu geordnet.
   * @param {ExternalZaehlungDto} zaehlung - Die Zählung, die zum Speichern aufbereitet werden soll.
   */
  function prepareForSaveZaehlungFjs(zaehlung: ExternalZaehlungDto) {
    // Map[knotenarmnr][richtung][strassenseite][zeitintervalle]
    const zeitintervalleProStrassenseiteProRichtungProKnotenarm: Map<
      string,
      Map<string, Map<string, Array<ZeitintervallDto>>>
    > = new Map<string, Map<string, Map<string, Array<ZeitintervallDto>>>>();

    zaehlung.knotenarme?.forEach((knotenarm: ExternalKnotenarmDto) => {
      const filedata = knotenarmFileStore.getFiledata(knotenarm.nummer);
      if (knotenarm.filename && filedata.length > 0) {
        const knotenarmNr: string = filedata[1].split(SEPARATOR)[3];
        const fileDataWithoutHeader = filedata.slice(3);

        // Alle weiteren Zeilen enthalten Zähldaten
        fileDataWithoutHeader.forEach((line: string) => {
          if (line.trim().length === 0) {
            // skip Leerzeilen
          } else {
            const values: Array<string> = line.split(SEPARATOR);

            const intervall: ZeitintervallDto =
              createZeitinvervallFromIntervallNr(values[0]);

            if (values[9].trim().length > 0) {
              intervall.fahrradfahrer = parseInt(values[9]);
            }

            if (values[10].trim().length > 0) {
              intervall.fussgaenger = parseInt(values[10]);
            }

            // Straßenseite auslesen
            let strassenseite: string = "";
            if (values[2].trim().length > 0) {
              strassenseite = values[2];
            }

            // HimmelsrichtungText auslesen
            let richtung: string = "";
            if (values[3].trim().length > 0) {
              richtung = values[3];
            }

            // Maps erstellen
            if (
              !zeitintervalleProStrassenseiteProRichtungProKnotenarm.has(
                knotenarmNr
              )
            ) {
              zeitintervalleProStrassenseiteProRichtungProKnotenarm.set(
                knotenarmNr,
                new Map<string, Map<string, Array<ZeitintervallDto>>>()
              );
            }
            if (
              !zeitintervalleProStrassenseiteProRichtungProKnotenarm
                .get(knotenarmNr)!
                .has(richtung)
            ) {
              zeitintervalleProStrassenseiteProRichtungProKnotenarm
                .get(knotenarmNr)!
                .set(richtung, new Map<string, Array<ZeitintervallDto>>());
            }
            if (
              !zeitintervalleProStrassenseiteProRichtungProKnotenarm
                .get(knotenarmNr)!
                .get(richtung)!
                .has(strassenseite)
            ) {
              zeitintervalleProStrassenseiteProRichtungProKnotenarm
                .get(knotenarmNr)!
                .get(richtung)!
                .set(strassenseite, new Array<ZeitintervallDto>());
            }

            // Zeitintervalle hinzufügen
            zeitintervalleProStrassenseiteProRichtungProKnotenarm
              .get(knotenarmNr)!
              .get(richtung)!
              .get(strassenseite)!
              .push(intervall);
          }
        });
      }
    });

    // Zeitintervalle in bereits vorhandene Längsverkehre einsortieren
    zaehlung.laengsverkehr?.forEach((lv: ExternalLaengsverkehrDto) => {
      if (
        isNil(lv.knotenarm) ||
        isNil(lv.richtung) ||
        isNil(lv.strassenseite)
      ) {
        return;
      }
      if (
        zeitintervalleProStrassenseiteProRichtungProKnotenarm.has(
          lv.knotenarm.toString()
        )
      ) {
        const zeitintervalleProStrassenseiteProRichtung: Map<
          string,
          Map<string, Array<ZeitintervallDto>>
        > = zeitintervalleProStrassenseiteProRichtungProKnotenarm.get(
          lv.knotenarm.toString()
        )!;
        if (
          zeitintervalleProStrassenseiteProRichtung.has(lv.richtung.toString())
        ) {
          const zeitintervalleProStrassenseite: Map<
            string,
            Array<ZeitintervallDto>
          > = zeitintervalleProStrassenseiteProRichtung.get(
            lv.richtung.toString()
          )!;
          if (zeitintervalleProStrassenseite.has(lv.strassenseite.toString())) {
            lv.zeitintervalle = zeitintervalleProStrassenseite.get(
              lv.strassenseite.toString()
            )!;
          }
        }
      }
    });
  }

  /**
   * Diese Funktion bereitet die QJS-Daten für die Speicherung vor.
   * D.h. es werden die CSV-Files in Zeitintervall-Objekte umgewandelt
   * und den Verkehrsbeziehungen zu geordnet.
   * @param {ExternalZaehlungDto} zaehlung - Die Zählung, die zum Speichern aufbereitet werden soll.
   */
  function prepareForSaveZaehlungQjs(zaehlung: ExternalZaehlungDto) {
    // Map[knotenarmnr][zielknotenarmnr (nach)][strassenseite][zeitintervalle]
    const zeitintervalleProKnotenarmProZielknotenarmProStrassenseite: Map<
      string,
      Map<string, Map<string, Array<ZeitintervallDto>>>
    > = new Map<string, Map<string, Map<string, Array<ZeitintervallDto>>>>();

    zaehlung.knotenarme?.forEach((knotenarm: ExternalKnotenarmDto) => {
      const filedata = knotenarmFileStore.getFiledata(knotenarm.nummer);
      if (knotenarm.filename && filedata.length > 0) {
        const knotenarmNr: string = filedata[1].split(SEPARATOR)[3];
        const fileDataWithoutHeader = filedata.slice(3);

        // Alle weiteren Zeilen enthalten Zähldaten
        fileDataWithoutHeader.forEach((line: string) => {
          if (line.trim().length === 0) {
            // skip Leerzeilen
          } else {
            const values: Array<string> = line.split(SEPARATOR);

            const intervall: ZeitintervallDto =
              createZeitinvervallFromIntervallNr(values[0]);

            if (values[9].trim().length > 0) {
              intervall.fahrradfahrer = parseInt(values[9]);
            }

            if (values[10].trim().length > 0) {
              intervall.fussgaenger = parseInt(values[10]);
            }

            // Zielknotenarm (nach) auslesen
            let zielknotenarm: string = "";
            if (values[1].trim().length > 0) {
              zielknotenarm = values[1];
            }

            // Straßenseite auslesen
            let strassenseite: string = "";
            if (values[2].trim().length > 0) {
              strassenseite = values[2];
            }

            // Verschachtelte Maps erstellen
            if (
              !zeitintervalleProKnotenarmProZielknotenarmProStrassenseite.has(
                knotenarmNr
              )
            ) {
              zeitintervalleProKnotenarmProZielknotenarmProStrassenseite.set(
                knotenarmNr,
                new Map<string, Map<string, Array<ZeitintervallDto>>>()
              );
            }
            if (
              !zeitintervalleProKnotenarmProZielknotenarmProStrassenseite
                .get(knotenarmNr)!
                .has(zielknotenarm)
            ) {
              zeitintervalleProKnotenarmProZielknotenarmProStrassenseite
                .get(knotenarmNr)!
                .set(zielknotenarm, new Map<string, Array<ZeitintervallDto>>());
            }
            if (
              !zeitintervalleProKnotenarmProZielknotenarmProStrassenseite
                .get(knotenarmNr)!
                .get(zielknotenarm)!
                .has(strassenseite)
            ) {
              zeitintervalleProKnotenarmProZielknotenarmProStrassenseite
                .get(knotenarmNr)!
                .get(zielknotenarm)!
                .set(strassenseite, new Array<ZeitintervallDto>());
            }

            // Zeitintervalle hinzufügen
            zeitintervalleProKnotenarmProZielknotenarmProStrassenseite
              .get(knotenarmNr)!
              .get(zielknotenarm)!
              .get(strassenseite)!
              .push(intervall);
          }
        });
      }
    });

    // Zeitintervalle in bereits vorhandenen Verkehrsbeziehungen einsortieren
    zaehlung.verkehrsbeziehungen?.forEach(
      (vz: ExternalVerkehrsbeziehungDto) => {
        if (isNil(vz.von) || isNil(vz.nach) || isNil(vz.strassenseite)) {
          return;
        }
        if (
          zeitintervalleProKnotenarmProZielknotenarmProStrassenseite.has(
            vz.von.toString()
          )
        ) {
          const zeitintervalleProZielknotenarmProStrassenseite: Map<
            string,
            Map<string, Array<ZeitintervallDto>>
          > = zeitintervalleProKnotenarmProZielknotenarmProStrassenseite.get(
            vz.von.toString()
          )!;
          if (
            zeitintervalleProZielknotenarmProStrassenseite.has(
              vz.nach.toString()
            )
          ) {
            const zeitintervalleProStrassenseite: Map<
              string,
              Array<ZeitintervallDto>
            > = zeitintervalleProZielknotenarmProStrassenseite.get(
              vz.nach.toString()
            )!;
            if (
              zeitintervalleProStrassenseite.has(vz.strassenseite.toString())
            ) {
              vz.zeitintervalle = zeitintervalleProStrassenseite.get(
                vz.strassenseite.toString()
              )!;
            }
          }
        }
      }
    );
  }

  /**
   * Bereitet die QU-Daten für das Speichern vor.
   * D.h. es werden die CSV-Files in Zeitintervall-Objekte umgewandelt
   * und den Querungsverkehren zu geordnet.
   * @param {ExternalZaehlungDto} zaehlung - Die Zählung, die zum Speichern aufbereitet werden soll.
   */
  function prepareForSaveZaehlungQu(zaehlung: ExternalZaehlungDto) {
    // Map[knotenarmnr][richtung][zeitintervalle]
    const zeitintervalleProRichtungProKnotenarm: Map<
      string,
      Map<string, Array<ZeitintervallDto>>
    > = new Map<string, Map<string, Array<ZeitintervallDto>>>();

    // CSV-Daten aller Knotenarme aus dem Store auslesen
    zaehlung.knotenarme?.forEach((knotenarm: ExternalKnotenarmDto) => {
      const filedata = knotenarmFileStore.getFiledata(knotenarm.nummer);
      if (knotenarm.filename && filedata.length > 0) {
        const knotenarmNr: string = filedata[1].split(SEPARATOR)[3];
        const fileDataWithoutHeader = filedata.slice(3);

        // Alle weiteren Zeilen enthalten Zähldaten
        fileDataWithoutHeader.forEach((line: string) => {
          if (line.trim().length === 0) {
            // skip Leerzeilen
          } else {
            const values: Array<string> = line.split(SEPARATOR);

            const intervall: ZeitintervallDto =
              createZeitinvervallFromIntervallNr(values[0]);

            if (values[9].trim().length > 0) {
              intervall.fahrradfahrer = parseInt(values[9]);
            }

            if (values[10].trim().length > 0) {
              intervall.fussgaenger = parseInt(values[10]);
            }

            // HimmelsrichtungText auslesen
            let richtung: string = "";
            if (values[3].trim().length > 0) {
              richtung = values[3];
            }

            // Maps erstellen
            if (!zeitintervalleProRichtungProKnotenarm.has(knotenarmNr)) {
              zeitintervalleProRichtungProKnotenarm.set(
                knotenarmNr,
                new Map<string, Array<ZeitintervallDto>>()
              );
            }
            if (
              !zeitintervalleProRichtungProKnotenarm
                .get(knotenarmNr)!
                .has(richtung)
            ) {
              zeitintervalleProRichtungProKnotenarm
                .get(knotenarmNr)!
                .set(richtung, new Array<ZeitintervallDto>());
            }

            // Zeitintervalle hinzufügenn
            zeitintervalleProRichtungProKnotenarm
              .get(knotenarmNr)!
              .get(richtung)!
              .push(intervall);
          }
        });
      }
    });

    // Zeitintervalle in bereits vorhandene Querungsverkehre einsortieren
    zaehlung.querungsverkehr?.forEach((qu: ExternalQuerungsverkehrDto) => {
      if (isNil(qu.knotenarm) || isNil(qu.richtung)) {
        return;
      }
      if (zeitintervalleProRichtungProKnotenarm.has(qu.knotenarm.toString())) {
        const zeitintervalleProRichtung: Map<
          string,
          Array<ZeitintervallDto>
        > = zeitintervalleProRichtungProKnotenarm.get(qu.knotenarm.toString())!;
        if (zeitintervalleProRichtung.has(qu.richtung.toString())) {
          qu.zeitintervalle = zeitintervalleProRichtung.get(
            qu.richtung.toString()
          )!;
        }
      }
    });
  }

  /**
   * Wandelt CSV-Daten in Zeitintervalle pro Verkehrsbeziehung um.
   * @param filedata Zeilen der CSV-Datei
   */
  function transformCsvDataToVerkehrsbeziehung(
    filedata: Array<string>
  ): Map<string, Array<ZeitintervallDto>> {
    const verkehrsbeziehungen: Map<string, Array<ZeitintervallDto>> = new Map<
      string,
      Array<ZeitintervallDto>
    >();
    const zeitintervalleProNach: Map<string, Array<ZeitintervallDto>> = new Map<
      string,
      Array<ZeitintervallDto>
    >();

    const knotenarmNr: string = filedata[1].split(SEPARATOR)[3];
    const fileDataWithoutHeader = filedata.slice(3);

    // Alle weiteren Zeilen enthalten Zähldaten
    fileDataWithoutHeader.forEach((line: string) => {
      if (line.trim().length === 0) {
        // skip Leerzeilen
      } else {
        const values: Array<string> = line.split(SEPARATOR);
        const intervall: ZeitintervallDto = createZeitinvervallFromIntervallNr(
          values[0]
        );

        // Bei Kreisverkehren steht hier e(infahrend), v(orbeifahrend) oder a(usfahrend) drinnen
        const knotenarmNach: string = values[1];

        // Wenn Nach noch nicht exisitert, dann leeres Array hinzufügen
        if (!zeitintervalleProNach.has(knotenarmNach)) {
          zeitintervalleProNach.set(knotenarmNach, []);
        }

        if (values[4].trim().length > 0) {
          intervall.pkw = parseInt(values[4]);
        }
        if (values[5].trim().length > 0) {
          intervall.lkw = parseInt(values[5]);
        }
        if (values[6].trim().length > 0) {
          intervall.lastzuege = parseInt(values[6]);
        }
        if (values[7].trim().length > 0) {
          intervall.busse = parseInt(values[7]);
        }
        if (values[8].trim().length > 0) {
          intervall.kraftraeder = parseInt(values[8]);
        }
        if (values[9].trim().length > 0) {
          intervall.fahrradfahrer = parseInt(values[9]);
        }
        if (values[10].trim().length > 0) {
          intervall.fussgaenger = parseInt(values[10]);
        }
        zeitintervalleProNach.get(knotenarmNach)!.push(intervall);
      }
    });

    zeitintervalleProNach.forEach((value, key) => {
      verkehrsbeziehungen.set(knotenarmNr + key, value);
    });
    return verkehrsbeziehungen;
  }

  /**
   * Erstellt ein ZeitintervallDto mit Start- und Endeuhrzeit auf Basis einer Intervallnr.
   * @param intervallNr
   */
  function createZeitinvervallFromIntervallNr(
    intervallNr: string
  ): ZeitintervallDto {
    const startEndeOfIntervallnummer: StartUhrzeitEndeUhrzeit =
      getStartEndeOfIntervallnummer(intervallNr);

    return {
      startUhrzeit: startEndeOfIntervallnummer.startUhrzeit,
      endeUhrzeit: startEndeOfIntervallnummer.endeUhrzeit,
    };
  }

  function getKeyOfVerkehrsbeziehung(
    fz: ExternalVerkehrsbeziehungDto,
    isKreisverkehr: boolean
  ): string {
    let key = `${fz.knotenarm}`;
    if (isKreisverkehr) {
      if (fz.hinein) {
        key += "e";
      } else if (fz.vorbei) {
        key += "v";
      } else if (fz.heraus) {
        key += "a";
      }
    } else {
      key = `${fz.von}${fz.nach}`;
    }
    return key;
  }

  function getStartEndeOfIntervallnummer(
    nummer: string
  ): StartUhrzeitEndeUhrzeit {
    return intervallnummern.get(nummer)!;
  }

  return {
    transformCsvDataInKnotenarmeToZeitintervalleAndAddToZaehlung,
  };
}
