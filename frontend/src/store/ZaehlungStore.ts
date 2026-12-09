import type {
  ExternalKnotenarmDto,
  ExternalVerkehrsbeziehungDto,
  ExternalZaehlungDto,
  Fahrzeug,
} from "@/api/client";

import { defineStore } from "pinia";
import { computed, ref } from "vue";

import { Status } from "@/api/client";
import DefaultObjectCreator from "@/util/DefaultObjectCreator";

export const useZaehlungStore = defineStore("zaehlungStore", () => {
  const zaehlung = ref(DefaultObjectCreator.createDefaultZaehlungDto());

  const getZaehlung = computed(() => zaehlung.value);

  const isZaehlungEditable = computed(() => {
    return (
      zaehlung.value.status === Status.Counting ||
      zaehlung.value.status === Status.Correction
    );
  });

  const isHochrechnungsfaktorEditable = computed(() => {
    return (
      zaehlung.value.status === Status.Created ||
      zaehlung.value.status === Status.Instructed
    );
  });

  const getKnotenarme = computed(() =>
    zaehlung.value.knotenarme ? zaehlung.value.knotenarme : []
  );

  const getVerkehrsbeziehungen = computed(() =>
    zaehlung.value.verkehrsbeziehungen ? zaehlung.value.verkehrsbeziehungen : []
  );

  const getKategorien = computed(() =>
    zaehlung.value.kategorien ? zaehlung.value.kategorien : []
  );

  function setZaehlung(payload: ExternalZaehlungDto) {
    zaehlung.value = Object.assign(payload, {
      knotenarme: payload.knotenarme ?? [],
      kategorien: payload.kategorien ?? [],
      verkehrsbeziehungen: payload.verkehrsbeziehungen ?? [],
      laengsverkehr: payload.laengsverkehr ?? [],
      querungsverkehr: payload.querungsverkehr ?? [],
    });
  }

  function setKnotenarme(payload: Array<ExternalKnotenarmDto>) {
    zaehlung.value.knotenarme = payload;
  }

  function addKnotenarm(payload: ExternalKnotenarmDto) {
    if (!zaehlung.value.knotenarme) {
      zaehlung.value.knotenarme = [];
    }
    zaehlung.value.knotenarme.push(payload);
  }

  function deleteKnotenarm(payload: number) {
    let toDelete: ExternalKnotenarmDto | undefined = undefined;
    if (!zaehlung.value.knotenarme) {
      zaehlung.value.knotenarme = [];
    }
    // Zu löschendes Element suchen
    zaehlung.value.knotenarme.forEach((knotenarm: ExternalKnotenarmDto) => {
      if (knotenarm.nummer === payload) {
        toDelete = knotenarm;
      }
    });
    // Wenn das Element existiert, wird dieses aus dem Array entfernt
    if (toDelete) {
      const index: number = zaehlung.value.knotenarme.indexOf(toDelete);
      if (index > -1) {
        zaehlung.value.knotenarme.splice(index, 1);
      }
    }
  }

  function addOrUpdateKnotenarm(payload: ExternalKnotenarmDto) {
    let toUpdate: ExternalKnotenarmDto | undefined = undefined;
    if (!zaehlung.value.knotenarme) {
      zaehlung.value.knotenarme = [];
    }
    // Zu aktualisierendes Element suchen
    zaehlung.value.knotenarme.forEach((knotenarm: ExternalKnotenarmDto) => {
      if (knotenarm.nummer === payload.nummer) {
        toUpdate = knotenarm;
      }
    });
    // Wenn das Element existiert, wird dieses im Array durch das Aktualiserte ersetzt
    if (toUpdate) {
      const index: number = zaehlung.value.knotenarme.indexOf(toUpdate);
      if (index > -1) {
        zaehlung.value.knotenarme[index] = payload;
      }
    }
    // Ansonsten wird es neu hinzugefügt
    else {
      zaehlung.value.knotenarme.push(payload);
    }
  }

  function addKategorie(payload: Fahrzeug) {
    if (!zaehlung.value.kategorien) {
      zaehlung.value.kategorien = [];
    }
    zaehlung.value.kategorien.push(payload);
  }

  function deleteKategorie(payload: Fahrzeug) {
    if (zaehlung.value.kategorien) {
      const index: number = zaehlung.value.kategorien.indexOf(payload);
      if (index > -1) {
        zaehlung.value.kategorien.splice(index, 1);
      }
    }
  }

  function addAllKategorien(payload: Array<Fahrzeug>) {
    zaehlung.value.kategorien = [];
    payload.forEach((fahrzeug: Fahrzeug) => {
      zaehlung.value.kategorien!.push(fahrzeug);
    });
  }

  function deleteAllKategorien() {
    zaehlung.value.kategorien = [];
  }

  function addAllVerkehrsbeziehungen(
    payload: Array<ExternalVerkehrsbeziehungDto>
  ) {
    zaehlung.value.verkehrsbeziehungen = [];
    payload.forEach((verkehrsbeziehungDto: ExternalVerkehrsbeziehungDto) => {
      zaehlung.value.verkehrsbeziehungen!.push(verkehrsbeziehungDto);
    });
  }

  function deleteVerkehrsbeziehungByKnotenarmnummer(payload: number) {
    if (zaehlung.value.verkehrsbeziehungen) {
      const toDelete: Array<ExternalVerkehrsbeziehungDto> = [];
      // Alle zu löschenden Verkehrsbeziehungen entfernen
      zaehlung.value.verkehrsbeziehungen.forEach(
        (fz: ExternalVerkehrsbeziehungDto) => {
          // Vom Knotenarm ausgehende Verkehrsbeziehungen heraussuchen
          if (fz.von === payload) {
            toDelete.push(fz);
          }
          // In den Knotenarm eingehende Verkehrsbeziehungen heraussuchen
          // U-Turn wird oben schon entfernt
          if (fz.von !== fz.nach && fz.nach === payload) {
            toDelete.push(fz);
          }
        }
      );
      // Alle gefundenen Verkehrsbeziehungen entfernen
      toDelete.forEach((deleteMe: ExternalVerkehrsbeziehungDto) => {
        const index: number =
          zaehlung.value.verkehrsbeziehungen!.indexOf(deleteMe);
        if (index > -1) {
          zaehlung.value.verkehrsbeziehungen!.splice(index, 1);
        }
      });
    }
  }

  function updateVerkehrsbeziehung(payload: ExternalVerkehrsbeziehungDto) {
    if (zaehlung.value.verkehrsbeziehungen) {
      let toUpdate: ExternalVerkehrsbeziehungDto | undefined = undefined;
      // Zu aktualisierendes Element suchen
      zaehlung.value.verkehrsbeziehungen.forEach(
        (verkehrsbeziehung: ExternalVerkehrsbeziehungDto) => {
          if (
            verkehrsbeziehung.von === payload.von &&
            verkehrsbeziehung.nach === payload.nach
          ) {
            toUpdate = verkehrsbeziehung;
          }
        }
      );
      // Wenn das Element existiert, wird dieses im Array durch das Aktualiserte ersetzt
      if (toUpdate) {
        const index: number =
          zaehlung.value.verkehrsbeziehungen.indexOf(toUpdate);
        if (index > -1) {
          zaehlung.value.verkehrsbeziehungen[index] = payload;
        }
      } else {
        // Ansonsten wird eine neue Verkehrsbeziehung hinzugefügt
        zaehlung.value.verkehrsbeziehungen.push(payload);
      }
    }
  }

  function deleteVerkehrsbeziehung(payload: ExternalVerkehrsbeziehungDto) {
    if (zaehlung.value.verkehrsbeziehungen) {
      let toDelete: ExternalVerkehrsbeziehungDto | undefined = undefined;
      // Alle zu löschenden Verkehrsbeziehungen entfernen
      zaehlung.value.verkehrsbeziehungen.forEach(
        (fz: ExternalVerkehrsbeziehungDto) => {
          // Vom Knotenarm ausgehende Verkehrsbeziehungen heraussuchen
          if (fz.von === payload.von && fz.nach === payload.nach) {
            toDelete = fz;
          }
        }
      );
      if (toDelete) {
        const index: number =
          zaehlung.value.verkehrsbeziehungen.indexOf(toDelete);
        if (index > -1) {
          zaehlung.value.verkehrsbeziehungen.splice(index, 1);
        }
      }
    }
  }

  function deleteAllVerkehrsbeziehungen() {
    zaehlung.value.verkehrsbeziehungen = [];
  }

  function updateVerkehrsbeziehungKreisverkehr(
    payload: ExternalVerkehrsbeziehungDto
  ) {
    if (zaehlung.value.verkehrsbeziehungen) {
      let toUpdate: ExternalVerkehrsbeziehungDto | undefined = undefined;
      // Zu aktualisierendes Element suchen
      zaehlung.value.verkehrsbeziehungen.forEach(
        (verkehrsbeziehung: ExternalVerkehrsbeziehungDto) => {
          if (
            verkehrsbeziehung.knotenarm === payload.knotenarm &&
            verkehrsbeziehung.heraus === payload.heraus &&
            verkehrsbeziehung.hinein === payload.hinein &&
            verkehrsbeziehung.vorbei === payload.vorbei
          ) {
            toUpdate = verkehrsbeziehung;
          }
        }
      );
      // Wenn das Element existiert, wird dieses im Array durch das Aktualiserte ersetzt
      if (toUpdate) {
        const index: number =
          zaehlung.value.verkehrsbeziehungen.indexOf(toUpdate);
        if (index > -1) {
          zaehlung.value.verkehrsbeziehungen[index] = payload;
        }
      } else {
        // Ansonsten wird eine neue Verkehrsbeziehung hinzugefügt
        zaehlung.value.verkehrsbeziehungen.push(payload);
      }
    }
  }

  function deleteVerkehrsbeziehungKreisverkehr(
    payload: ExternalVerkehrsbeziehungDto
  ) {
    if (zaehlung.value.verkehrsbeziehungen) {
      let toDelete: ExternalVerkehrsbeziehungDto | undefined = undefined;
      // Alle zu löschenden Verkehrsbeziehungen entfernen
      zaehlung.value.verkehrsbeziehungen.forEach(
        (fz: ExternalVerkehrsbeziehungDto) => {
          // Vom Knotenarm ausgehende Verkehrsbeziehungen heraussuchen
          if (
            fz.knotenarm === payload.knotenarm &&
            fz.heraus === payload.heraus &&
            fz.hinein === payload.hinein &&
            fz.vorbei === payload.vorbei
          ) {
            toDelete = fz;
          }
        }
      );
      if (toDelete) {
        const index: number =
          zaehlung.value.verkehrsbeziehungen.indexOf(toDelete);
        if (index > -1) {
          zaehlung.value.verkehrsbeziehungen.splice(index, 1);
        }
      }
    }
  }

  return {
    getZaehlung,
    isHochrechnungsfaktorEditable,
    isZaehlungEditable,
    getKnotenarme,
    getVerkehrsbeziehungen,
    getKategorien,
    setZaehlung,
    setKnotenarme,
    addKnotenarm,
    deleteKnotenarm,
    addOrUpdateKnotenarm,
    addKategorie,
    deleteKategorie,
    addAllKategorien,
    deleteAllKategorien,
    addAllVerkehrsbeziehungen,
    deleteVerkehrsbeziehungByKnotenarmnummer,
    updateVerkehrsbeziehung,
    deleteVerkehrsbeziehung,
    deleteAllVerkehrsbeziehungen,
    updateVerkehrsbeziehungKreisverkehr,
    deleteVerkehrsbeziehungKreisverkehr,
  };
});
