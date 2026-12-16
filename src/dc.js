import { Component } from 'react';
// Minimal stand-in for the prototype's DCLogic: a class component whose
// renderVals() output is handed to a JSX view converted from the prototype.
export class DCLogic extends Component {
  render() {
    const View = this.constructor.View;
    return View(this.renderVals());
  }
}
