import { createSlice } from "@reduxjs/toolkit";

const dashboardUiSlice = createSlice({
  name: "dashboardUi",
  initialState: { moreMenuOpen: false },
  reducers: {
    setMoreMenuOpen: (state, action) => { state.moreMenuOpen = action.payload; },
    toggleMoreMenu: (state) => { state.moreMenuOpen = !state.moreMenuOpen; },
  },
});

export const { setMoreMenuOpen, toggleMoreMenu } = dashboardUiSlice.actions;
export default dashboardUiSlice.reducer;
