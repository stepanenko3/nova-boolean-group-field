<template>
    <DefaultField
        :field="currentField"
        :errors="errors"
        :full-width-content="true"
        :show-help-text="showHelpText"
    >
        <template #field>
            <Button
                v-if="!currentlyIsReadonly && value.length > 0"
                class="mb-5"
                variant="outline"
                :label="__('Toggle All')"
                @click.prevent.stop="toggleGroup(value)"
            />

            <div class="grid md:grid-cols-12 gap-4">
                <div
                    v-for="group in groups"
                    :key="group.key"
                    class="md:col-span-4 space-y-2"
                >
                    <h3
                        class="uppercase tracking-wide cursor-pointer font-bold text-xs"
                        @click="toggleGroup(group.options)"
                    >
                        {{ group.key || __("Main") }}
                    </h3>

                    <Checkbox
                        v-for="option in group.options"
                        :key="option.name"
                        :model-value="option.checked"
                        :label="option.label"
                        :disabled="currentlyIsReadonly"
                        :dusk="`${currentField.attribute}-${option.name}`"
                        @change="toggle(option, $event)"
                    />
                </div>
            </div>
        </template>
    </DefaultField>
</template>

<script>
import { DependentFormField, HandlesValidationErrors } from "laravel-nova";
import { Button, Checkbox } from "laravel-nova-ui";
import { groupOptions, optionsWithState, parseValue } from "../support/options.js";

export default {
    components: { Button, Checkbox },

    mixins: [HandlesValidationErrors, DependentFormField],

    data: () => ({
        value: [],
    }),

    watch: {
        // dependsOn() can replace the options (#4): rebuild the checkboxes whenever the synced
        // field changes, whatever hook the Nova version calls after a sync.
        "currentField.options": {
            handler() {
                this.setInitialValue();
            },
            deep: true,
        },
    },

    methods: {
        setInitialValue() {
            // What the user already toggled wins over the stored value; nothing is written back into the field.
            const values = { ...parseValue(this.currentField.value), ...this.finalPayload };

            this.value = optionsWithState(this.currentField.options, values);
        },

        fill(formData) {
            this.fillIfVisible(formData, this.attributeName, JSON.stringify(this.finalPayload));
        },

        toggle(option, checked) {
            option.checked = Boolean(checked);

            this.emitFieldValueChange(this.attributeName, JSON.stringify(this.finalPayload));
        },

        toggleGroup(options) {
            const check = options.some((option) => !option.checked);

            options.forEach((option) => (option.checked = check));

            this.emitFieldValueChange(this.attributeName, JSON.stringify(this.finalPayload));
        },

        onSyncedField() {
            this.setInitialValue();
        },
    },

    computed: {
        attributeName() {
            return this.fieldAttribute ?? this.currentField.attribute;
        },

        finalPayload() {
            return Object.fromEntries(this.value.map((option) => [option.name, option.checked]));
        },

        groups() {
            return groupOptions(this.value);
        },
    },
};
</script>
