import { createTheme } from "@mui/material/styles";
import { dataColors, fontFamily } from "./boschTokens";
export default createTheme({
 palette:{primary:{main:dataColors[0]},secondary:{main:dataColors[1]},success:{main:dataColors[3]},warning:{main:"#946200"},error:{main:"#C62828"},background:{default:"#E6E6E6",paper:"#FFFFFF"},text:{primary:"#000000",secondary:"#454545"}},
 typography:{fontFamily,fontSize:14,h4:{fontSize:24,fontWeight:700},h5:{fontSize:20,fontWeight:700},h6:{fontSize:16,fontWeight:600},body1:{fontSize:14},body2:{fontSize:14},caption:{fontSize:12},button:{fontSize:14,textTransform:"none",fontWeight:600}},
 shape:{borderRadius:6},
 components:{MuiCssBaseline:{styleOverrides:{body:{fontFamily}}},MuiTooltip:{styleOverrides:{tooltip:{backgroundColor:"#004975",color:"#FFFFFF",fontSize:12}}}}
});
