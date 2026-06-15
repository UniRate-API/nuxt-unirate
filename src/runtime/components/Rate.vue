<script setup>
const props = defineProps({
  from: { type: String, required: true },
  to: { type: String, required: true },
  rate: { type: Number, required: true },
  decimals: { type: Number, default: 4 },
  locale: { type: String, default: undefined },
})

const formatted = computed(() =>
  new Intl.NumberFormat(props.locale, {
    minimumFractionDigits: props.decimals,
    maximumFractionDigits: props.decimals,
  }).format(props.rate),
)
</script>

<template>{{ formatted }}</template>
