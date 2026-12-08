<script setup>
import { useNotifyStore } from '~/stores/notify'
const notify = useNotifyStore()
</script>

<template>
  <v-snackbar v-model="notify.show" :color="notify.color" location="top" timeout="3500" data-testid="snackbar">
    {{ notify.text }}
  </v-snackbar>
</template>
