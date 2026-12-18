import * as v from "valibot";

/** Configura el comportamiento global de Valibot para las validaciones de la API. */
export const configureValibot = () => {
	v.setGlobalConfig({ abortPipeEarly: true });
	v.setSpecificMessage(v.object, (issue) =>
		issue.expected === "Object"
			? "Debe ser un objeto JSON válido."
			: "Este campo es obligatorio.",
	);
};
