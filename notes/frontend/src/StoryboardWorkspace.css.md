# StoryboardWorkspace.css

`StoryboardWorkspace.css` styles the scene resume view and its shot cards. It uses the shared color variables and base page styles from `index.css` and `App.css`.

- `.storyboard-page`, `.storyboard-heading`, and `.shot-count` lay out scene identity and the count of saved shots.
- `.scene-summary` and its scene-fact and dialogue selectors present the saved scene information above the storyboard.
- `.shot-review`, `.shot-list`, `.shot-card`, `.camera-fields`, and `.frame-description` style the ordered shot sequence and camera plan.
- `.shot-illustration`, `.image-placeholder`, and `.image-pending-tag` distinguish a returned public image URL from a shot that has not been illustrated.
- `.empty-storyboard` styles the no-shot breakdown call to action; `.storyboard-state` styles loading and request failure feedback.
- Media queries collapse shot and scene layouts for narrow screens.
