#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace BlockBurst.Editor
{
    public static class BlockBurstProjectSetup
    {
        [MenuItem("Block Burst/Build Main Scene & Mobile Settings")]
        public static void SetupProject()
        {
            ConfigureArtSprites();
            ConfigureMobileDefaults();
            CreateMainScene();
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            Debug.Log("[BlockBurst] MainScene, Sprite imports, and mobile portrait settings configured successfully.");
        }

        private static void ConfigureArtSprites()
        {
            string artDir = "Assets/Resources/Art";
            if (!Directory.Exists(artDir)) return;

            int webpCount = 0;
            string[] files = Directory.GetFiles(artDir, "*.*", SearchOption.TopDirectoryOnly);
            foreach (string path in files)
            {
                if (path.EndsWith(".meta")) continue;
                if (path.EndsWith(".webp", System.StringComparison.OrdinalIgnoreCase)) webpCount++;
                string assetPath = path.Replace("\\", "/");
                TextureImporter importer = AssetImporter.GetAtPath(assetPath) as TextureImporter;
                if (importer == null) continue;

                importer.textureType = TextureImporterType.Sprite;
                importer.spriteImportMode = SpriteImportMode.Single;
                importer.mipmapEnabled = false;
                importer.filterMode = FilterMode.Bilinear;
                importer.textureCompression = TextureImporterCompression.CompressedHQ;
                importer.SaveAndReimport();
            }

            if (webpCount > 0 && Resources.Load<Texture2D>("Art/block_blue") == null)
            {
                Debug.LogWarning("[BlockBurst] Assets/Resources/Art contains .webp files. Install a Unity WebP importer/decoder package (e.g. unity-webp) so Unity imports .webp as Texture2D/Sprite.");
            }
        }

        private static void ConfigureMobileDefaults()
        {
            PlayerSettings.productName = "Block Burst!";
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.Portrait;
            PlayerSettings.allowedAutorotateToPortrait = true;
            PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
            PlayerSettings.allowedAutorotateToLandscapeLeft = false;
            PlayerSettings.allowedAutorotateToLandscapeRight = false;
            QualitySettings.vSyncCount = 0;
        }

        private static void CreateMainScene()
        {
            if (!Directory.Exists("Assets/Scenes"))
                Directory.CreateDirectory("Assets/Scenes");

            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);
            if (Camera.main != null)
                Camera.main.backgroundColor = new Color(0.027f, 0.043f, 0.118f, 1f);

            new GameObject("BlockBurstGame", typeof(BlockBurst.GameBootstrap));

            const string scenePath = "Assets/Scenes/MainScene.unity";
            EditorSceneManager.SaveScene(scene, scenePath);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(scenePath, true) };
        }
    }
}
#endif

