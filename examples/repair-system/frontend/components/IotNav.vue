<template>
  <!-- แท็บสลับ Dashboard 5 รูปแบบ (รูปแบบละ 1 หน้า) -->
  <v-tabs color="primary" class="mb-4" show-arrows>
    <v-tab to="/iot/cards" prepend-icon="mdi-card-text">Stat Cards</v-tab>
    <v-tab to="/iot/line" prepend-icon="mdi-chart-line">Line</v-tab>
    <v-tab to="/iot/bar" prepend-icon="mdi-chart-bar">Bar</v-tab>
    <v-tab to="/iot/gauge" prepend-icon="mdi-gauge">Gauge</v-tab>
    <v-tab to="/iot/table" prepend-icon="mdi-table">Table</v-tab>
  </v-tabs>
</template>
