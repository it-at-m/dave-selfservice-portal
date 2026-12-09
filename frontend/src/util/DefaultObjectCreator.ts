import type {
  ConfigurationDto,
  ExternalZaehlungDto,
  MapConfigurationDto,
  TenantConfigurationDto,
  ZaehlstelleConfigurationDto,
} from "@/api/client";

import { LatLng } from "leaflet";

import { Quelle, Status, Wetter } from "@/api/client";

export default class DefaultObjectCreator {
  private static readonly MUNICH_CENTER_LATITUDE: number = 48.137227;
  private static readonly MUNICH_CENTER_LONGITUDE: number = 11.575517;

  public static createCenterOfMunichLatLng(): LatLng {
    return new LatLng(
      this.MUNICH_CENTER_LATITUDE,
      this.MUNICH_CENTER_LONGITUDE
    );
  }

  public static createDefaultZaehlungDto(): ExternalZaehlungDto {
    return {
      knotenarme: [],
      kategorien: [],
      verkehrsbeziehungen: [],
      laengsverkehr: [],
      querungsverkehr: [],
      quelle: Quelle.Manually,
      wetter: Wetter.NoInformation,
      status: Status.Created,
      kreisverkehr: false,
      sonderzaehlung: false,
      zaehlIntervall: 15,
      unreadMessagesDienstleister: false,
    };
  }

  public static createDefaultConfigurationDto(): ConfigurationDto {
    return {
      zaehlstelle: this.createDefaultZaehlstelleConfigurationDto(),
      tenant: this.createDefaultTenantConfigurationDto(),
    };
  }

  public static createDefaultZaehlstelleConfigurationDto(): ZaehlstelleConfigurationDto {
    return {
      automaticNumberAssignment: true,
      linkDocumentationCsvFileForUploadZaehlung: "",
    };
  }

  public static createDefaultMapConfigurationDto(): MapConfigurationDto {
    return {
      // München Zentrum
      lat: "48.137227",
      lng: "11.575517",
      zoom: 12,
      baseLayers: [],
      overlayLayers: [],
    };
  }

  public static createDefaultTenantConfigurationDto(): TenantConfigurationDto {
    return {
      datenportalHeader: "",
      mapConfiguration: this.createDefaultMapConfigurationDto(),
    };
  }
}
