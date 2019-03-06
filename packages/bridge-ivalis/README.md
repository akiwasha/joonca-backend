# bridge-ivalis

Bridge between Joonca and Ivalis, this service is polling Joonca API for order notifications.

## Reference

- [Ivalis API](https://app.swaggerhub.com/apis/ivalisgroup/hrprovider/0.3)

###

- Annulations "delete" sur une order est une update avec un status "cancelled"
- Pas de suppression définitive dans les DB
- Delete enrollment vraiment delete
- Missions incomplètes toutes personnes bonne à prendre.
- Timesheets début avril.

Fin de mission

- Update sur l'order, status -> closed
