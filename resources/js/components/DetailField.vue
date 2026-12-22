<template>
    <PanelItem :index="index" :field="field">
        <template #value>
            <div v-if="options.length > 0" class="grid md:grid-cols-12 gap-4">
                <div
                    v-for="group in groups"
                    :key="group.key"
                    class="md:col-span-4 space-y-2"
                >
                    <h3 class="uppercase tracking-wide font-bold text-xs">
                        {{ group.key || __("Main") }}
                    </h3>

                    <ul class="space-y-2">
                        <li
                            v-for="option in group.options"
                            :key="option.name"
                            :class="option.checked ? 'text-green-500' : 'text-red-500'"
                            class="flex items-center rounded-full font-bold text-sm leading-tight space-x-2"
                        >
                            <IconBoolean class="flex-none" :value="option.checked" />
                            <span>{{ option.label }}</span>
                        </li>
                    </ul>
                </div>
            </div>
            <span v-else>{{ field.noValueText }}</span>
        </template>
    </PanelItem>
</template>

<script>
import { groupOptions, visibleOptions } from "../support/options.js";

export default {
    props: ["index", "resource", "resourceName", "resourceId", "field"],

    computed: {
        options() {
            return visibleOptions(this.field);
        },

        groups() {
            return groupOptions(this.options);
        },
    },
};
</script>
