<script setup>
const props = defineProps({
  amount: { type: Number, required: true },
  currency: { type: String, required: true },
  decimals: { type: Number, default: 2 },
  locale: { type: String, default: undefined },
})

const formatted = computed(() =>
  new Intl.NumberFormat(props.locale, {
    style: 'currency',
    currency: props.currency,
    minimumFractionDigits: props.decimals,
    maximumFractionDigits: props.decimals,
  }).format(props.amount),
)
</script>

<template>{{ formatted }}</template>
