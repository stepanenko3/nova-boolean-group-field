<template>
    <FilterContainer>
        <span>{{ filter.name }}</span>

        <template #filter>
            <div class="space-y-2">
                <IconBooleanOption
                    v-for="option in field.options"
                    :key="option.value"
                    :dusk="`${field.uniqueKey}-filter-${option.value}-option`"
                    :resource-name="resourceName"
                    :filter="filter"
                    :option="option"
                    label="label"
                    @change="handleChange"
                />
            </div>
        </template>
    </FilterContainer>
</template>

<script>
export default {
    emits: ["change"],

    props: {
        resourceName: {
            type: String,
            required: true,
        },
        filterKey: {
            type: String,
            required: true,
        },
        lens: String,
    },

    methods: {
        handleChange() {
            this.$emit("change");
        },
    },

    computed: {
        filter() {
            return this.$store.getters[`${this.resourceName}/getFilter`](
                this.filterKey
            );
        },

        field() {
            return this.filter.field;
        },
    },
};
</script>
