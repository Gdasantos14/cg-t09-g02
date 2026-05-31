import { CGFapplication } from "../lib/CGF.js";
import { GameScene } from "./GameScene.js";
import { GameInterface } from "./GameInterface.js";

function main() {

    var app = new CGFapplication(document.body);
    
    var scene = new GameScene();
    var interfaceObj = new GameInterface();
    
    app.init();
    app.setScene(scene);
    app.setInterface(interfaceObj);
    
    interfaceObj.setActiveCamera(scene.camera);
    
    app.run();
}

main();