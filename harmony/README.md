# Pixel Worlds for HarmonyOS PC

像素世界是 Justin Finkelman 的 [Pixel Worlds](https://github.com/finktheartist/pixel-worlds) 在鸿蒙 PC 上的离线版本。六个场景和独立演示来自同一份上游源码。应用内的 MIT 许可证入口对应随包复制的完整许可证。

## 构建

需要 Git、Node.js 22.13 或更高版本，以及带 HarmonyOS API 26 SDK 的 DevEco Studio。应用 ID 为 `io.pixelworlds.pc`，目标设备类型为 2in1，最低系统版本为 HarmonyOS 6.1.1（API 24）。

```powershell
node --test harmony/tests/*.test.mjs
./harmony/build.ps1 -DevEcoHome 'D:\Tools\DevEcoStudioLittleCity' -Mode debug -Package hap
```

构建脚本审计上游源码、打包离线资源，再运行官方 Hvigor。调试 HAP 在 `harmony/entry/build/default/outputs/default/` 下。使用官方 HDC 覆盖安装及启动。

```powershell
hdc -t 127.0.0.1:10024 install harmony/entry/build/default/outputs/default/entry-default-unsigned.hap
hdc -t 127.0.0.1:10024 shell aa start -a EntryAbility -b io.pixelworlds.pc
```

如需应用市场构建产物，用 `-Mode release -Package app`。分发所用 APP 需要按目标渠道配置签名。

## 适配记录

上游基线为 `0c3da8446f8a4fb1182bebc0eab72b0114605ed5`。上游文件保留在仓库原路径，鸿蒙扩展集中在 `harmony/`。

| 适配 | 位置 | 更新时验证和撤回条件 |
|---|---|---|
| 宿主与离线加载 | `entry/src/main/ets/platform/LocalResources.ets`、`tools/package-web.mjs` | 本地来源拦截和同源 iframe 保证展厅能够驱动 Round、Sigil。上游增加运行资源时更新随包清单，并重跑六项互动。上游提供可以承载同样离线体验的鸿蒙宿主后复核这层。 |
| 独立演示的返回入口 | `entry/src/main/ets/pages/Index.ets` | 单独打开场景后可返回展厅的相同卡片。上游提供等效导航后撤回原生按钮。 |
| 源码提示、许可证与示例输入 | `tools/web-source.mjs` | 打包期把复制提示中的源码和工作流链接固定至该上游提交，增加本地 MIT 入口及 Keep 示例文字。上游提供适用于离线宿主的公开链接或示例后，删除对应覆盖。 |
| 作者外链 | `tools/web-source.mjs`、`entry/src/main/ets/pages/Index.ets` | 三个既有署名链接由用户点击后交给系统浏览器。上游改动链接时核对来源；ArkWeb 提供等效安全的外链处理后可撤回覆盖。 |

更新前先用 `git fetch upstream main` 拉取上游。合入新基线后同步更新 `tools/web-source.mjs` 的提交和资源清单，检查覆盖锚点，再运行 `node harmony/tools/audit-upstream.mjs` 和测试。Keep 输入用于本地示例，Hoard 的删除和 Raven 的发送均为演示。应用无需网络权限。

## 首版验证

四项资源与覆盖测试通过，上游审计通过。打包网页在隔离的浏览器中验证了六个场景的交互、同源进度控制、六条复制提示及本地许可证。测试期间未出现外部网络请求或页面脚本错误。

Debug HAP 已在 HarmonyOS 6.1.1 PC 模拟器安装启动。原生窗口验证了 Keep 示例输入，Round 滑杆及内嵌场景同时更新到 71%，从 Round 独立页返回后仍选中 Round。真机尚未验证。
