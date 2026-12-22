<?php

namespace Stepanenko3\NovaBooleanGroup;

use Closure;
use Illuminate\Support\Arr;
use Laravel\Nova\Contracts\FilterableField;
use Laravel\Nova\Fields\Field;
use Laravel\Nova\Fields\SupportsDependentFields;
use Laravel\Nova\Fields\FieldFilterable;
use Laravel\Nova\Fields\Filters\BooleanGroupFilter;
use Laravel\Nova\Fields\Filters\Filter;
use Laravel\Nova\Http\Requests\NovaRequest;
use Laravel\Nova\Nova;

class BooleanGroup extends Field implements FilterableField
{
    // dependsOn() comes from Nova's Field itself.
    use FieldFilterable;
    use SupportsDependentFields;

    /**
     * The field's component.
     *
     * @var string
     */
    public $component = 'nova-boolean-group-field';

    /**
     * The text to be used when there are no booleans to show.
     *
     * @var string
     */
    public $noValueText = 'No Data';

    /**
     * The options for the field.
     *
     * @var array
     */
    public $options = [];

    /**
     * Determine false values should be hidden.
     *
     * @var bool
     */
    public $hideFalseValues;

    /**
     * Determine true values should be hidden.
     *
     * @var bool
     */
    public $hideTrueValues;

    /**
     * Set the options for the field.
     *
     * @param array|Closure():(array|\Illuminate\Support\Collection)|\Illuminate\Support\Collection $options
     *
     * @return $this
     */
    public function options(mixed $options): static
    {
        // Only a Closure is called: a callable array or string (['Foo', 'bar'], 'date') is a list of options.
        if ($options instanceof Closure) {
            $options = $options();
        }

        $options = collect($options);
        $isAssoc = Arr::isAssoc($options->all());

        // Nested arrays become groups ("2019.march"); the order is kept as given (#3).
        // Names are strings so that numeric keys (IDs, years) work in the browser.
        $this->options = $options
            ->dot()
            ->map(fn ($label, $name) => [
                'label' => $label,
                'name' => (string) ($isAssoc ? $name : $label),
            ])
            ->values()
            ->all();

        return $this;
    }

    /**
     * Whether false values should be hidden on the index.
     *
     * @return $this
     */
    public function hideFalseValues(): static
    {
        $this->hideTrueValues = false;
        $this->hideFalseValues = true;

        return $this;
    }

    /**
     * Whether true values should be hidden on the index.
     *
     * @return $this
     */
    public function hideTrueValues(): static
    {
        $this->hideTrueValues = true;
        $this->hideFalseValues = false;

        return $this;
    }

    /**
     * Set the text to be used when there are no booleans to show.
     *
     * @return $this
     */
    public function noValueText(string $text): static
    {
        $this->noValueText = $text;

        return $this;
    }

    /**
     * Prepare the field for JSON serialization.
     */
    public function serializeForFilter(): array
    {
        return transform($this->jsonSerialize(), function ($field) {
            $field['options'] = collect($field['options'])->transform(fn ($option) => [
                'label' => $option['label'],
                'value' => $option['name'],
            ]);

            return Arr::only($field, ['uniqueKey', 'options']);
        });
    }

    /**
     * Prepare the field for JSON serialization.
     *
     * @return array<string, mixed>
     */
    public function jsonSerialize(): array
    {
        return array_merge(parent::jsonSerialize(), [
            'hideTrueValues' => $this->hideTrueValues,
            'hideFalseValues' => $this->hideFalseValues,
            'options' => $this->options,
            'noValueText' => Nova::__($this->noValueText),
        ]);
    }

    /**
     * Hydrate the given attribute on the model based on the incoming request.
     *
     * @param string $requestAttribute
     * @param object $model
     * @param string $attribute
     */
    protected function fillAttributeFromRequest(NovaRequest $request, $requestAttribute, $model, $attribute): void
    {
        if ($request->exists($requestAttribute)) {
            $value = $request[$requestAttribute];

            // The form sends JSON; an API client may send the array itself.
            $model->{$attribute} = is_string($value) ? json_decode($value, true) : $value;
        }
    }

    /**
     * Make the field filter.
     */
    protected function makeFilter(NovaRequest $request): Filter
    {
        return new BooleanGroupFilter($this);
    }

    /**
     * Define the default filterable callback.
     *
     * @return callable(NovaRequest, \Illuminate\Database\Eloquent\Builder, mixed, string):void
     */
    protected function defaultFilterableCallback()
    {
        return function (NovaRequest $request, $query, $value, $attribute): void {
            $value = collect($value)->reject(fn ($value) => null === $value)->all();

            $query->when(!empty($value), fn ($query) => $query->whereJsonContains($attribute, $value));
        };
    }
}
