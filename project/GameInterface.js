import {CGFinterface, dat} from '../lib/CGF.js';

/**
 * GameInterface
 * Creates an control panel overlaying the WebGL canvas to monitor gameplay variables
 */
export class GameInterface extends CGFinterface {
    constructor() {
        super();
    }

    init(application) {
        // Run the base setup logic from the CGFinterface parent class
        super.init(application);

        // .listen() forces the UI to actively poll and refresh the display if the value changes
        
        this.gui = new dat.GUI();

        // Displays current health points
        // Constrains the display limits between 0 and 200
        this.gui.add(this.scene, 'hp').min(0).max(200).name('Health Points').listen();

        // Displays the current score, in thsi case, the elapsed time in seconds
        this.gui.add(this.scene, 'score').name('Score (sec)').listen();

        // Counts how many haybales the player has successfully delivered in total
        this.gui.add(this.scene, 'balesDelivered').name('Bales Delivered').listen();

        // Displays the most recent damage taken by the player due to collision with scenery elements
        this.gui.add(this.scene, 'lastDamage').name('Damage Taken').listen();

        // Displays the most recent health restoration due to deliver of haybales
        this.gui.add(this.scene, 'lastHeal').name('HP Restored').listen();

        return true;
    };
}
