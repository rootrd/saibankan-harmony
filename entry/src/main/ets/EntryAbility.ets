import UIAbility from '@ohos.app.ability.UIAbility';
import AbilityConstant from '@ohos.app.ability.AbilityConstant';
import Want from '@ohos.app.ability.Want';
import window from '@ohos.window';
import webview from '@ohos.web.webview';
import hilog from '@ohos.hilog';

const DOMAIN: number = 0x5B1A;
const TAG: string = 'SaibankanAbility';

export default class EntryAbility extends UIAbility {
  onCreate(want: Want, launchParam: AbilityConstant.LaunchParam): void {
    // Allow remote WebView debugging during development.
    webview.WebviewController.setWebDebuggingAccess(true);
    hilog.info(DOMAIN, TAG, 'onCreate');
  }

  onWindowStageCreate(windowStage: window.WindowStage): void {
    const mainWindow: window.Window = windowStage.getMainWindowSync();
    // Immersive landscape courtroom.
    mainWindow.setWindowLayoutFullScreen(true).catch((err: Error) => {
      hilog.warn(DOMAIN, TAG, 'setWindowLayoutFullScreen failed: %{public}s', err.message);
    });
    mainWindow.setWindowSystemBarEnable([]).catch((err: Error) => {
      hilog.warn(DOMAIN, TAG, 'setWindowSystemBarEnable failed: %{public}s', err.message);
    });
    mainWindow.setPreferredOrientation(window.Orientation.LANDSCAPE).catch((err: Error) => {
      hilog.warn(DOMAIN, TAG, 'setPreferredOrientation failed: %{public}s', err.message);
    });
    mainWindow.setWindowKeepScreenOn(true).catch((err: Error) => {
      hilog.warn(DOMAIN, TAG, 'setWindowKeepScreenOn failed: %{public}s', err.message);
    });

    windowStage.loadContent('pages/Index', (err) => {
      if (err.code) {
        hilog.error(DOMAIN, TAG, 'loadContent failed: %{public}d %{public}s', err.code, err.message);
        return;
      }
      hilog.info(DOMAIN, TAG, 'loadContent success');
    });
  }

  onForeground(): void {
    hilog.info(DOMAIN, TAG, 'onForeground');
  }

  onBackground(): void {
    hilog.info(DOMAIN, TAG, 'onBackground');
  }

  onWindowStageDestroy(): void {
    hilog.info(DOMAIN, TAG, 'onWindowStageDestroy');
  }

  onDestroy(): void {
    hilog.info(DOMAIN, TAG, 'onDestroy');
  }
}
