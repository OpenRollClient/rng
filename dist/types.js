/** What produced a draw — audit only. An enum, since contracts take no string unions. */
export var ERngDrawKind;
(function (ERngDrawKind) {
    ERngDrawKind[ERngDrawKind["Next"] = 0] = "Next";
    ERngDrawKind[ERngDrawKind["Int"] = 1] = "Int";
    ERngDrawKind[ERngDrawKind["Float"] = 2] = "Float";
    ERngDrawKind[ERngDrawKind["Chance"] = 3] = "Chance";
    ERngDrawKind[ERngDrawKind["Pick"] = 4] = "Pick";
    ERngDrawKind[ERngDrawKind["Weighted"] = 5] = "Weighted";
    ERngDrawKind[ERngDrawKind["Shuffle"] = 6] = "Shuffle";
    ERngDrawKind[ERngDrawKind["Gaussian"] = 7] = "Gaussian";
})(ERngDrawKind || (ERngDrawKind = {}));
