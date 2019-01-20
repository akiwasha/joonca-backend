# utils-rome

### Basic activities

```bash
$ rg 'Réceptionner un produit'
unix_item_v337_utf8.csv
"code_ogr","libelle","code_type_referentiel","code_ref_rubrique","code_tete_rgpmt","libelle_activite_impression","libelle_en_tete_regroupement"
6479:"117547","Réceptionner un produit","2","6","","",""
6480:"117547","Réceptionner un produit","2","9","","",""

unix_referentiel_activite_v337_utf8.csv
"code_ogr","code_tete_rgpmt","libelle_activite","libelle_activite_impression","code_type_activite","libelle_type_activite","code_type_item_activite","libelle_type_item_activite","statut"
4016:"117547",,"Réceptionner un produit",,3,"ACTIVITE DE BASE ET/OU SPECIFIQUE",2,"SIMPLE","1"
```

```bash
unix_liens_rome_referentiels_v337_utf8.csv
34992:"N1103","117547","6","1","2","8","1","1"
```

#### All

```bash
$ rg 'N1103","[0-9]+","6'
unix_liens_rome_referentiels_v337_utf8.csv
34984:"N1103","110036","6","1","2","8","3","1"
34985:"N1103","110038","6","1","2","8","6","1"
34992:"N1103","117547","6","1","2","8","1","1"
34996:"N1103","119849","6","1","2","8","4","1"
34997:"N1103","119851","6","1","2","8","2","1"
35000:"N1103","121270","6","1","2","8","8","1"
35003:"N1103","123330","6","1","2","8","5","1"
35013:"N1103","124547","6","1","2","8","9","1"
35014:"N1103","126444","6","1","2","8","7","1"
```

### Basic skills

```bash
$ rg 'Lecture de plan de stockage'
unix_referentiel_competence_v337_utf8.csv
"code_ogr","libelle_competence","code_type_competence","libelle_type_competence","statut"
1759:"110040","Lecture de plan de stockage","1","SAVOIRS THEORIQUES ET PROCEDURAUX","1"

unix_item_v337_utf8.csv
"code_ogr","libelle","code_type_referentiel","code_ref_rubrique","code_tete_rgpmt","libelle_activite_impression","libelle_en_tete_regroupement"
4736:"110040","Lecture de plan de stockage","1","7","","",""
```

```bash
unix_liens_rome_referentiels_v337_utf8.csv
34986:"N1103","110040","7","1","1","8","1","1"
```

#### All

```bash
$ rg 'N1103","[0-9]+","7'
unix_liens_rome_referentiels_v337_utf8.csv
34966:"N1103","100016","7","1","1","8","6","1"
34967:"N1103","100089","7","1","1","8","7","1"
34969:"N1103","100290","7","1","1","8","4","1"
34971:"N1103","101506","7","1","1","8","3","1"
34972:"N1103","101829","7","1","1","8","2","1"
34986:"N1103","110040","7","1","1","8","1","1"
35011:"N1103","124449","7","1","1","8","5","1"
```

### Specialized activities

```bash
$ rg 'Utiliser un engin nécessitant une habilitation'
unix_en_tete_regroupement_v337_utf8.csv
603:"598","Utiliser un engin nécessitant une habilitation :"

unix_item_v337_utf8.csv
"code_ogr","libelle","code_type_referentiel","code_ref_rubrique","code_tete_rgpmt","libelle_activite_impression","libelle_en_tete_regroupement"
7762:"120405","Utiliser un engin nécessitant une habilitation","2","9","","",""

unix_referentiel_activite_v337_utf8.csv
"code_ogr","code_tete_rgpmt","libelle_activite","libelle_activite_impression","code_type_activite","libelle_type_activite","code_type_item_activite","libelle_type_item_activite","statut"
4904:"120405",,"Utiliser un engin nécessitant une habilitation",,3,"ACTIVITE DE BASE ET/OU SPECIFIQUE",2,"SIMPLE","1"
```

```bash
$ rg 'N1103.*"10","1","1","9"' ./unix_liens_rome_referentiels_v337_utf8.csv
35005:"N1103","123696","10","1","1","9","1","1"
35006:"N1103","123697","10","1","1","9","2","1"
35007:"N1103","123698","10","1","1","9","3","1"
35008:"N1103","123718","10","1","1","9","4","1"
35009:"N1103","123721","10","1","1","9","5","1"
35010:"N1103","123722","10","1","1","9","6","1"
```

```bash
$ rg 'N1103.*120405'
unix_coherence_item_v337_utf8.csv
25231:"N1103","120405"

unix_liens_rome_referentiels_v337_utf8.csv
"code_rome","code_ogr","code_ref_rubrique","position_bloc","code_type_referentiel","code_compo_bloc","position_item","id_priorisation"
34999:"N1103","120405","9","1","2","9","1","1"
```

#### All

- **by `position_bloc`**

```bash
$ rg 'N1103","[0-9]+","9'
unix_liens_rome_referentiels_v337_utf8.csv
34987:"N1103","114765","9","4","2","9","2","1"
34988:"N1103","115560","9","3","2","9","1","1"
34989:"N1103","116932","9","5","2","9","2","1"
34990:"N1103","117256","9","6","2","9","2","1"
34991:"N1103","117482","9",row:"2","2","9","1","1"
34998:"N1103","119858","9","5","2","9","1","1"
34999:"N1103","120405","9",row:"1","2","9","1","1"
35001:"N1103","121698","9","6","2","9","1","1"
35004:"N1103","123660","9","4","2","9","1","1"
```

### Specialized skills

```bash
$ rg 'Chariots élévateurs à mât rétractable'
unix_referentiel_competence_v337_utf8.csv
"code_ogr","libelle_competence","code_type_competence","libelle_type_competence","statut"
4091:"123721","Chariots élévateurs à mât rétractable (CACES R 389-5)","1","SAVOIRS THEORIQUES ET PROCEDURAUX","1"

unix_item_v337_utf8.csv
"code_ogr","libelle","code_type_referentiel","code_ref_rubrique","code_tete_rgpmt","libelle_activite_impression","libelle_en_tete_regroupement"
10194:"123721","Chariots élévateurs à mât rétractable (CACES R 389-5)","1","10","","",""
```

```bash
unix_liens_rome_referentiels_v337_utf8.csv
"code_rome","code_ogr","code_ref_rubrique","position_bloc","code_type_referentiel","code_compo_bloc","position_item","id_priorisation"
35009:"N1103","123721","10","1","1","9","5","1"
```

#### All

```bash
$ rg 'N1103","[0-9]+","10'
unix_liens_rome_referentiels_v337_utf8.csv
"code_rome","code_ogr","code_ref_rubrique","position_bloc","code_type_referentiel","code_compo_bloc","position_item","id_priorisation"
34968:"N1103","100113","10","5","1","9","1","1"
34970:"N1103","100381","10","6","1","9","1","1"
34973:"N1103","102995","10","6","1","9","2","1"
34993:"N1103","119000","10","5","1","9","3","1"
34994:"N1103","119391","10","5","1","9","4","1"
34995:"N1103","119508","10","5","1","9","2","1"
35002:"N1103","123019","10",row:"2","1","9","1","1"
35005:"N1103","123696","10","1","1","9","1","1"
35006:"N1103","123697","10","1","1","9","2","1"
35007:"N1103","123698","10","1","1","9","3","1"
35008:"N1103","123718","10","1","1","9","4","1"
35009:"N1103","123721","10","1","1","9","5","1"
35010:"N1103","123722","10",row:"1","1","9","6","1"
35012:"N1103","124452","10","3","1","9","1","1"
```

#### 123722

```bash
$ rg 'Déplacement, chargement, transfert de chariots s'
unix_referentiel_competence_v337_utf8.csv
4092:"123722","Déplacement, chargement, transfert de chariots sans activité de production (CACES R 389-6)","1","SAVOIRS THEORIQUES ET PROCEDURAUX","1"

unix_item_v337_utf8.csv
10195:"123722","Déplacement, chargement, transfert de chariots sans activité de production (CACES R 389-6)","1","10","","",""
```

```bash
unix_coherence_item_v337_utf8.csv
25242:"N1103","123722"

unix_liens_rome_referentiels_v337_utf8.csv
"code_rome","code_ogr","code_ref_rubrique","position_bloc","code_type_referentiel","code_compo_bloc","position_item","id_priorisation"
35010:"N1103","123722","10","1","1","9","6","1"
```

#### 123019

```bash
$ rg 'Techniques de conditionnement'
unix_referentiel_competence_v337_utf8.csv
3907:"123019","Techniques de conditionnement","1","SAVOIRS THEORIQUES ET PROCEDURAUX","1"

unix_item_v337_utf8.csv
9598:"123019","Techniques de conditionnement","1","10","","",""
9599:"123019","Techniques de conditionnement","1","7","","",""
```

```bash
unix_coherence_item_v337_utf8.csv
25234:"N1103","123019"

unix_liens_rome_referentiels_v337_utf8.csv
"code_rome","code_ogr","code_ref_rubrique","position_bloc","code_type_referentiel","code_compo_bloc","position_item","id_priorisation"
35002:"N1103","123019","10","2","1","9","1","1"
```
