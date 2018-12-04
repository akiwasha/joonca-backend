## Missions

### Ivalis Order

> status

```
pending: waiting for HR provider response (accept or reject)
accepted: enrollment of persons is available
locked: mission is about to start, enrollment is no longer available
closed: timesheets are generated and available for the HR provider
```

```json
{
  "order": {
    "id": "string",
    "idValis": "string",
    "idExternal": "string",
    "hrProviderId": "string",
    "subsidiary": "AUSTRIA",
    "status": "pending",
    "mission": {
      "id": "string",
      "idValis": "string",
      "subProject": {
        "id": "string",
        "idValis": "string",
        "project": {
          "id": "string",
          "idValis": "string",
          "store": {
            "brand": "string",
            "name": "string",
            "reference": "string"
          }
        },
        "date": "string"
      },
      "description": {
        "shortDescription": "string",
        "longDescription": "string",
        "publicDetails": "string",
        "privateDetails": "string"
      },
      "location": {
        "address": {
          "street": "string",
          "postalCode": "string",
          "city": "string",
          "state": "string",
          "country": "string"
        },
        "comment": "string"
      },
      "schedule": {
        // pas de multiple plages a priori multiple commandes
        "meetingTime": "2018-11-29T10:44:46.895Z", // convocation
        "startTime": "2018-11-29T10:44:46.895Z",
        "endTime": "2018-11-29T10:44:46.895Z", // optionnel
        "estimatedDuration": 0 // durée flexible? (mix, max + nb heures) flex.
      }
    },
    "request": {
      "numberPersons": 0, // idéalement juste joonca
      "additionalPersons": 0, // réservistes
      "enrollmentDeadline": "2018-11-29T10:44:46.895Z",
      "profile": "string", // késako? à voir en interne côté Ivalis
      "role": "string", // késako?
      "level": "string", // késako?
      "maxHourlyRate": 0,
      "comment": "string"
    },
    "timestamp": "2018-11-29T10:44:46.895Z"
  }
}
```
