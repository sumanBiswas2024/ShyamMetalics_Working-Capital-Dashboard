sap.ui.define([
	"sap/ui/core/UIComponent",
	"sap/ui/Device",
	"Z_Working_Capital_Shyam_Metalics/model/models"
], function(UIComponent, Device, models) {
	"use strict";

	return UIComponent.extend("Z_Working_Capital_Shyam_Metalics.Component", {

		metadata: {
			manifest: "json"
		},

		/**
		 * The component is initialized by UI5 automatically during the startup of the app and calls the init method once.
		 * @public
		 * @override
		 */
		init: function() {
			// call the base component's init function
			UIComponent.prototype.init.apply(this, arguments);

			// set the device model
			this.setModel(models.createDeviceModel(), "device");
		}
	});
});