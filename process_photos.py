import os
import json
from PIL import Image
from PIL.ExifTags import TAGS, GPSTAGS

# ====== 配置区域 ======
PHOTO_DIR = 'photos'
OUTPUT_FILE = 'winchester.json'

# 手动坐标列表 (已修正所有符号)
MANUAL_LOCATIONS = {
    "rw1.jpg": [51.070631481979895, -1.298651797140358],
    "rw2.jpg": [51.070594087946425, -1.2984937358539672],
    "rw3.jpg": [51.07040634035982, -1.2987337148816314],
    "rw4.jpg": [51.07031038018809, -1.298658780718843],
    "rw5.jpg": [51.07041885688929, -1.298979385111532],
    "puregym1.jpg": [51.07018369656811, -1.2970916914212958],
    "puregym2.jpg": [51.070272275155084, -1.296528954144089],
    "tesco1.jpg": [51.068459250810164, -1.2934337313561763],
    "tesco2.jpg": [51.06862765975871, -1.2932470880831233],
    "tesco3.jpg": [51.070631481979895, -1.298651797140358],
    "ep1.jpg": [51.06961849439686, -1.2996481848956916],
    "wsa1.jpg": [51.06594223492573, -1.309512161689572],
    "waitrose1.jpg": [51.07433106180133, -1.3370893525260323],
    "waitrose2.jpg": [51.074417852772086, -1.33699279299793]
}

def get_exif_data(image):
    exif_data = {}
    try:
        info = image._getexif()
        if info:
            for tag, value in info.items():
                decoded = TAGS.get(tag, tag)
                if decoded == "GPSInfo":
                    gps_data = {}
                    for t in value:
                        sub_decoded = GPSTAGS.get(t, t)
                        gps_data[sub_decoded] = value[t]
                    exif_data[decoded] = gps_data
                else:
                    exif_data[decoded] = value
    except:
        pass
    return exif_data

def get_lat_lon(exif_data):
    gps_info = exif_data.get("GPSInfo")
    if not gps_info: return None, None

    def convert_to_degrees(value):
        try:
            d = float(value[0])
            m = float(value[1])
            s = float(value[2])
            return d + (m / 60.0) + (s / 3600.0)
        except:
            return 0.0

    try:
        lat = convert_to_degrees(gps_info['GPSLatitude'])
        lon = convert_to_degrees(gps_info['GPSLongitude'])

        if gps_info.get('GPSLatitudeRef') != "N": lat = -lat
        if gps_info.get('GPSLongitudeRef') != "E": lon = -lon
        return lat, lon
    except:
        return None, None

data_list = []
print(f"正在扫描 {PHOTO_DIR} 文件夹...")

if not os.path.exists(PHOTO_DIR):
    print(f"错误：找不到文件夹 '{PHOTO_DIR}'。请确保文件夹名字正确。")
else:
    for filename in os.listdir(PHOTO_DIR):
        if filename.lower().endswith(('.jpg', '.jpeg', '.png', '.heic')):
            filepath = os.path.join(PHOTO_DIR, filename)
            
            lat, lon = None, None
            timestamp = 'Unknown Time'

            # 1. 尝试从 EXIF 获取
            try:
                image = Image.open(filepath)
                exif = get_exif_data(image)
                timestamp = exif.get('DateTimeOriginal', 'Manual Entry')
                lat, lon = get_lat_lon(exif)
            except Exception as e:
                # print(f"无法读取图片 EXIF: {filename}")
                pass

            # 2. 如果 EXIF 失败，检查手动列表
            if (lat is None or lon is None) and filename in MANUAL_LOCATIONS:
                print(f"应用手动坐标: {filename}")
                lat, lon = MANUAL_LOCATIONS[filename]

            # 3. 如果拿到了坐标，写入数据
            if lat is not None and lon is not None:
                data_list.append({
                    "name": filename,
                    "url": f"{PHOTO_DIR}/{filename}",
                    "coordinates": [lon, lat], # Mapbox 格式 [经度, 纬度]
                    "timestamp": str(timestamp)
                })
                if filename not in MANUAL_LOCATIONS:
                    print(f"自动提取成功: {filename}")
            else:
                print(f"⚠️ 跳过 (无坐标): {filename}")

    # 保存文件
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(data_list, f, indent=4)

    print(f"\n处理完成！共生成 {len(data_list)} 个点。数据已保存到 {OUTPUT_FILE}")