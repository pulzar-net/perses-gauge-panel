package model

import (
	"github.com/perses/shared/cue/common"
)

kind: "PulzrGaugePanel"
spec: close({
	// How each series becomes one value: last-number unless set.
	calculation?: common.#calculation
	format?:      common.#format
	// The scale: 0 to 100 unless set.
	min?: number
	max?: number
	// The series' name under each gauge, as the stock GaugeChart's legend.
	legend?: close({
		show?: bool
	})
	// Queries, by index, drawn as a small arrow outside every gauge's scale instead of as gauges.
	markers?: [...int & >=0]
	// The names and colors of the scale below the band, in it and above it. The band is the
	// query's two series labeled band=lo and band=hi.
	zones?: close({
		below?:  #zone
		inside?: #zone
		above?:  #zone
	})
})

#zone: close({
	name?:  string & !=""
	color?: string & !=""
})
