sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/MessageToast",
	"sap/m/MessageBox",
	"sap/viz/ui5/controls/Popover",
	"Z_Working_Capital_Shyam_Metalics/model/mockData",
	"sap/ui/core/ResizeHandler"
], function(Controller, JSONModel, MessageToast, MessageBox, VizPopover, MockData, ResizeHandler) {
	"use strict";

	return Controller.extend("Z_Working_Capital_Shyam_Metalics.controller.dashboard", {
		onInit: function() {
			this._oData = MockData;
			var oInitialData = Object.assign({}, this._oData);
			oInitialData.scenario = "company";
			oInitialData.isCompanyScenario = true;
			oInitialData.isProfitCenterScenario = false;
			oInitialData.hasData = false;
			var oDashboardModel = new JSONModel(oInitialData);
			oDashboardModel.setProperty("/bridgeSvg", this._buildBridgeSvg());
			this.getView().setModel(oDashboardModel, "dashboard");
			this.byId("profitCenterScenarioView").getController().initialize(this._oData, this);
			this._applyScenarioKpis();
		},

		_getTotalRecord: function() {
			return this._oData.entitySets.TotalWorkingCapital[0];
		},

		_applyScenarioKpis: function() {
			var oModel = this.getView().getModel("dashboard");
			if (oModel.getProperty("/scenario") === "profitCenter") {
				this.byId("profitCenterScenarioView").getController().applySelection();
				return;
			}
			var oTotals = this._oData.entitySets.TotalWorkingCapital[0];
			oModel.setProperty("/assets", oTotals.assets.toFixed(2));
			oModel.setProperty("/liabilities", oTotals.liabilities.toFixed(2));
			oModel.setProperty("/nwc", oTotals.nwc.toFixed(2));
			oModel.setProperty("/ratio", oTotals.ratio.toFixed(2));
			oModel.setProperty("/debtors", oTotals.debtors.toFixed(2));
			oModel.setProperty("/debtorShare", oTotals.debtorShare.toFixed(1));
		},

		onScenarioChange: function(oEvent) {
			var oItem = oEvent.getParameter("item");
			var sScenario = oItem ? oItem.getKey() : oEvent.getSource().getSelectedKey();
			var oModel = this.getView().getModel("dashboard");
			oModel.setProperty("/scenario", sScenario);
			oModel.setProperty("/isCompanyScenario", sScenario === "company");
			oModel.setProperty("/isProfitCenterScenario", sScenario === "profitCenter");
			this._applyScenarioKpis();
		},

		_buildBridgeSvg: function(nSvgHeight) {
			var d = this._oData;
			var aSteps = [{
				label: ["Debtors"],
				amount: parseFloat(d.debtors),
				kind: "delta"
			}, {
				label: ["Inventory", "(RM+FG+BP)"],
				amount: parseFloat(d.inventory),
				kind: "delta"
			}, {
				label: ["Inventory", "(Stores)"],
				amount: parseFloat(d.stores),
				kind: "delta"
			}, {
				label: ["Current Assets", "(Net)"],
				amount: parseFloat(d.assets),
				kind: "total"
			}, {
				label: ["Creditors"],
				amount: -parseFloat(d.creditors),
				kind: "delta"
			}, {
				label: ["Advance to", "Creditor"],
				amount: -parseFloat(d.advance),
				kind: "delta"
			}, {
				label: ["LC Creditors", "(Import)"],
				amount: -parseFloat(d.lcImport),
				kind: "delta"
			}, {
				label: ["LC Creditors", "(Domestic)"],
				amount: -parseFloat(d.lcDomestic),
				kind: "delta"
			}, {
				label: ["A. Treds", "(MSME Bill Disc.)"],
				amount: -parseFloat(d.treds),
				kind: "delta"
			}, {
				label: ["WCDL"],
				amount: -parseFloat(d.wcdl),
				kind: "delta"
			}, {
				label: ["CC A/c"],
				amount: -parseFloat(d.ccAccount),
				kind: "delta"
			}, {
				label: ["Net Working", "Capital"],
				amount: parseFloat(d.nwc),
				kind: "total"
			}];
			var nWidth = 1200,
				nHeight = nSvgHeight || 560,
				nTop = 40,
				nPlotHeight = nHeight - 170;
			var nMin = -110,
				nMax = 140,
				nLeft = 65,
				nStep = 92,
				nBarWidth = 48;
			var y = function(nValue) {
				return nTop + (nMax - nValue) * nPlotHeight / (nMax - nMin);
			};
			var f = function(nValue) {
				return Math.abs(nValue).toFixed(2);
			};
			var aParts = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ' + nHeight +
				'" width="100%" height="100%" role="img" aria-label="Working capital bridge in Crores">'
			];
			aParts.push(
				'<style>.wc-axis{font:12px Arial,sans-serif;fill:#526176}.wc-value{font:600 12px Arial,sans-serif;fill:#172b45}.wc-label{font:11px Arial,sans-serif;fill:#26374d}.wc-grid{stroke:#dce3eb;stroke-width:1}.wc-connector{stroke:#8795a7;stroke-width:1.5;stroke-dasharray:4 3}</style>'
			);
			[-100, -50, 0, 50, 100].forEach(function(nTick) {
				var nY = y(nTick);
				aParts.push('<line class="wc-grid" x1="' + nLeft + '" y1="' + nY + '" x2="1185" y2="' + nY + '"/><text class="wc-axis" x="' + (
					nLeft - 10) + '" y="' + (nY + 4) + '" text-anchor="end">' + nTick + '</text>');
			});
			aParts.push('<text class="wc-axis" x="18" y="24">Crores</text>');
			var nCumulative = 0;
			aSteps.forEach(function(oStep, i) {
				var nX = nLeft + 14 + i * nStep;
				var nStart = oStep.kind === "total" ? 0 : nCumulative;
				var nEnd = oStep.kind === "total" ? oStep.amount : nCumulative + oStep.amount;
				var nTopY = y(Math.max(nStart, nEnd));
				var nBottomY = y(Math.min(nStart, nEnd));
				var sColor = oStep.kind === "total" ? (i === aSteps.length - 1 ? "#315b8f" : "#276b32") : (oStep.amount >= 0 ? (i === 0 ?
					"#388e3c" : "#3183d8") : "#ef6b21");
				if (i > 0) {
					var nPrevX = nLeft + 14 + (i - 1) * nStep + nBarWidth;
					aParts.push('<line class="wc-connector" x1="' + nPrevX + '" y1="' + y(nCumulative) + '" x2="' + nX + '" y2="' + y(nCumulative) +
						'"/>');
				}
				aParts.push('<rect x="' + nX + '" y="' + nTopY + '" width="' + nBarWidth + '" height="' + Math.max(3, nBottomY - nTopY) +
					'" rx="2" fill="' + sColor + '"/>');
				var sValue = oStep.amount < 0 ? '(' + f(oStep.amount) + ')' : f(oStep.amount);
				aParts.push('<text class="wc-value" x="' + (nX + nBarWidth / 2) + '" y="' + Math.max(18, nTopY - 7) + '" text-anchor="middle">' +
					sValue + '</text>');
				oStep.label.forEach(function(sLine, nLine) {
					aParts.push('<text class="wc-label" x="' + (nX + nBarWidth / 2) + '" y="' + (nTop + nPlotHeight + 35 + nLine * 15) +
						'" text-anchor="middle">' + sLine + '</text>');
				});
				nCumulative = oStep.kind === "total" ? oStep.amount : nEnd;
			});
			aParts.push('<text class="wc-axis" x="' + (nWidth - 18) + '" y="' + (nHeight - 6) +
				'" text-anchor="end">Working capital bridge</text></svg>');
			return aParts.join("");
		},

		onAfterRendering: function() {
			if (this._chartsConfigured) {
				return;
			}
			this._chartsConfigured = true;
			// layout only: let the bridge graph fill the height of its card
			var oBody = this.getView().$().find(".dashboardBody")[0];
			if (oBody) {
				this._sResizeId = ResizeHandler.register(oBody, this._fitBridge.bind(this));
			}
			setTimeout(this._fitBridge.bind(this), 300);
			this._aChartSettings = [{
				id: "comparisonChart",
				palette: ["#398e32", "#f97316"]
			}, {
				id: "assetChart",
				palette: ["#388e2f", "#347fe0", "#f5b400"]
			}, {
				id: "liabilityChart",
				palette: ["#347fe0", "#f97316", "#378d32", "#eab308", "#8b5fc0", "#13a0aa", "#ec5a88"]
			}];
			this._mPopovers = {};
			// the charts are only rendered once data is shown (after Go), so configure each one whenever it renders
			this._aChartSettings.forEach(function(oSetting) {
				var oChart = this.byId(oSetting.id);
				if (oChart) {
					oChart.addEventDelegate({
						onAfterRendering: function() {
							setTimeout(this._configureChart.bind(this, oSetting), 0);
						}.bind(this)
					});
					this._configureChart(oSetting);
				}
			}, this);
		},

		_configureChart: function(oSetting) {
			var oChart = this.byId(oSetting.id);
			if (!oChart || !oChart.getDomRef()) {
				return;
			}
			var bDonut = oSetting.id === "assetChart" || oSetting.id === "liabilityChart";
			var oPlotArea = {
				dataLabel: bDonut ? {
					visible: true,
					type: "percentage",
					hideWhenOverlap: false
				} : {
					visible: true,
					type: "value",
					hideWhenOverlap: false,
					formatString: "#,##0.00"
				},
				colorPalette: oSetting.palette
			};
			oChart.setVizProperties({
				title: {
					visible: false
				},
				legend: {
					visible: false
				},
				plotArea: oPlotArea,
				valueAxis: {
					title: {
						visible: false
					},
					label: {
						visible: true,
						formatString: "#,##0"
					}
				},
				categoryAxis: {
					title: {
						visible: false
					},
					label: {
						visible: true,
						hideWhenOverlap: false,
						style: {
							fontSize: "12px"
						}
					}
				}
			});
			if (bDonut) {
				oChart.setVizScales([{
					feed: "color",
					palette: oSetting.palette
				}]);
			}
			var sUid = oChart.getVizUid();
			var oEntry = this._mPopovers[oSetting.id];
			if (sUid && (!oEntry || oEntry.uid !== sUid)) {
				if (oEntry) {
					oEntry.popover.destroy();
				}
				var oPopover = new VizPopover();
				oPopover.connect(sUid);
				this.getView().addDependent(oPopover);
				this._mPopovers[oSetting.id] = {
					uid: sUid,
					popover: oPopover
				};
			}
		},

		_fitBridge: function() {
			var oEl = this.getView().$().find(".bridgePlot")[0];
			if (!oEl || !oEl.clientWidth || !oEl.clientHeight) {
				return;
			}
			var nHeight = Math.max(420, Math.round(1200 * oEl.clientHeight / oEl.clientWidth));
			if (nHeight === this._nBridgeHeight) {
				return;
			}
			this._nBridgeHeight = nHeight;
			this.getView().getModel("dashboard").setProperty("/bridgeSvg", this._buildBridgeSvg(nHeight));
		},

		onExit: function() {
			if (this._sResizeId) {
				ResizeHandler.deregister(this._sResizeId);
			}
		},

		onProfitCenterChange: function(oEvent) {
			this.byId("profitCenterScenarioView").getController().onProfitCenterChange(oEvent);
		},

		onGo: function() {
			var sCompany = this.byId("companyCode").getValue().trim();
			var oFrom = this.byId("dateFrom").getDateValue();
			var oTo = this.byId("dateTo").getDateValue();
			var aMissing = [];
			if (!sCompany) {
				aMissing.push("Company Code");
				this.byId("companyCode").setValueState("Error").setValueStateText("Company code is required");
			} else {
				this.byId("companyCode").setValueState("None");
			}
			if (!oFrom) {
				aMissing.push("Posting Date From");
				this.byId("dateFrom").setValueState("Error");
			} else {
				this.byId("dateFrom").setValueState("None");
			}
			if (!oTo) {
				aMissing.push("Posting Date To");
				this.byId("dateTo").setValueState("Error");
			} else {
				this.byId("dateTo").setValueState("None");
			}
			if (aMissing.length) {
				MessageBox.error("Enter the required filters: " + aMissing.join(", ") + ".");
				return;
			}
			if (oFrom > oTo) {
				this.byId("dateTo").setValueState("Error");
				MessageBox.error("Posting Date To must be on or after Posting Date From.");
				return;
			}
			var sAsOf = this._formatDate(oTo);
			var oModel = this.getView().getModel("dashboard");
			oModel.setProperty("/asOf", sAsOf);
			oModel.setProperty("/hasData", true);
			this._applyScenarioKpis();
			MessageToast.show(oModel.getProperty("/scenario") === "profitCenter" ? "Profit center view updated for " + sCompany + "." :
				"Working capital data loaded for company " + sCompany + ".");
		},

		onReset: function() {
			this.byId("companyCode").setValue("").setValueState("None");
			this.byId("dateFrom").setDateValue(null).setValueState("None");
			this.byId("dateTo").setDateValue(null).setValueState("None");
			this.byId("profitCenterFilter").setSelectedKeys([]);
			this.getView().getModel("dashboard").setProperty("/selectedProfitCenterKeys", []);
			this.getView().getModel("dashboard").setProperty("/selectedProfitCenters", []);
			this._applyScenarioKpis();
			this.getView().getModel("dashboard").setProperty("/hasData", false);
			MessageToast.show("Filters cleared. Enter company code and posting date range to continue.");
		},

		onCompanyHelp: function() {
			var sCompanies = this._oData.companies.map(function(oCompany) {
				return oCompany.code + " – " + oCompany.name;
			}).join("\n");
			MessageBox.information("Demo company codes:\n" + sCompanies);
		},

		_formatDate: function(oDate) {
			var pad = function(n) {
				return n < 10 ? "0" + n : n;
			};
			return pad(oDate.getDate()) + "." + pad(oDate.getMonth() + 1) + "." + oDate.getFullYear();
		}
	});
});