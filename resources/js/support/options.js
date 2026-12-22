// Shared by the form, detail and index fields.

/** The stored value as an object of name => bool (it may come as a JSON string when the attribute is not cast). */
export function parseValue(value) {
    if (typeof value === "string") {
        try {
            value = JSON.parse(value);
        } catch {
            return {};
        }
    }

    return value && typeof value === "object" ? value : {};
}

/** The field's options with their checked state, in the order the server sent them. */
export function optionsWithState(options, value) {
    const values = parseValue(value);

    return (options || []).map((option) => ({
        name: String(option.name),
        label: option.label,
        checked: Boolean(values[option.name]),
    }));
}

/**
 * Options grouped by the part of their name before the last dot ("2019.march" -> "2019").
 * An array of { key, options } keeps the server's order: object keys like "2019" would be sorted by JavaScript (#3).
 */
export function groupOptions(options) {
    const groups = [];

    for (const option of options) {
        const key = option.name.split(".").slice(0, -1).join(".");
        let group = groups.find((g) => g.key === key);

        if (!group) {
            group = { key, options: [] };
            groups.push(group);
        }

        group.options.push(option);
    }

    return groups;
}

export function visibleOptions(field) {
    return optionsWithState(field.options, field.value).filter(
        (option) => !(field.hideFalseValues === true && !option.checked) && !(field.hideTrueValues === true && option.checked),
    );
}
